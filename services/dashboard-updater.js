const db = require('../database/connection');
const logger = require('../utils/logger');
const { buildDashboardEmbed } = require('./embed-builder');
const { PING_CHANGE_THRESHOLD } = require('../utils/constants');

function shouldUpdate(server, newStatus) {

  if (server.last_polled_at === null) return true;

  if (server.last_online !== newStatus.online) return true;

  if (!newStatus.online) return false;

  if (server.last_players_online !== (newStatus.players?.online ?? 0)) return true;
  if (server.last_players_max !== (newStatus.players?.max ?? 0)) return true;

  if (server.last_version !== newStatus.version) return true;

  const cleanMotd = (newStatus.motd || '').substring(0, 500);
  if ((server.last_motd || '') !== cleanMotd) return true;

  if (newStatus.favicon_hash && server.last_favicon_hash !== newStatus.favicon_hash) return true;

  if (
    server.last_latency !== null &&
    newStatus.ping !== null &&
    Math.abs(server.last_latency - newStatus.ping) < PING_CHANGE_THRESHOLD
  ) {
    return false;
  }

  if (
    server.last_latency !== null &&
    newStatus.ping !== null &&
    Math.abs(server.last_latency - newStatus.ping) >= PING_CHANGE_THRESHOLD
  ) {
    return true;
  }

  return false;
}

async function updateDashboards(client, server, status) {
  const needsUpdate = shouldUpdate(server, status);

  if (!needsUpdate) {
    logger.debug(`Smart diff: No meaningful change for ${server.host}:${server.port}, skipping dashboard update`);
    return;
  }

  logger.info(`Updating dashboards for ${server.host}:${server.port}`);

  const dashboards = await db('dashboards')
    .join('guilds', 'dashboards.guild_id', 'guilds.id')
    .where('dashboards.server_id', server.id)
    .select(
      'dashboards.*',
      'guilds.guild_id as discord_guild_id'
    );

  for (const dashboard of dashboards) {
    try {
      await updateSingleDashboard(client, dashboard, server, status);
    } catch (err) {
      logger.error(`Failed to update dashboard ${dashboard.id} in guild ${dashboard.discord_guild_id}: ${err.message}`);
    }
  }

  await db('servers')
    .where('id', server.id)
    .update({
      last_online: status.online,
      last_players_online: status.players?.online ?? 0,
      last_players_max: status.players?.max ?? 0,
      last_latency: status.ping,
      last_version: status.version,
      last_motd: (status.motd || '').substring(0, 500),
      last_favicon_hash: status.favicon_hash || null,
      last_polled_at: new Date(),
      updated_at: new Date(),
    });
}

async function updateSingleDashboard(client, dashboard, server, status) {
  const guild = client.guilds.cache.get(dashboard.discord_guild_id);
  if (!guild) {
    logger.warn(`Guild ${dashboard.discord_guild_id} not found in cache`);
    return;
  }

  const channel = guild.channels.cache.get(dashboard.channel_id);
  if (!channel) {
    logger.warn(`Channel ${dashboard.channel_id} not found in guild ${guild.name}`);
    return;
  }

  const embedData = await buildDashboardEmbed(server, status, { refreshInterval: dashboard.refresh_interval });

  if (dashboard.message_id) {

    try {
      const message = await channel.messages.fetch(dashboard.message_id);
      await message.edit(embedData);

      await db('dashboards')
        .where('id', dashboard.id)
        .update({ last_updated_at: new Date(), updated_at: new Date() });

      logger.debug(`Edited dashboard message ${dashboard.message_id}`);
      return;
    } catch (err) {

      logger.warn(`Could not edit message ${dashboard.message_id}: ${err.message}. Creating new.`);
    }
  }

  try {
    const newMessage = await channel.send(embedData);

    await db('dashboards')
      .where('id', dashboard.id)
      .update({
        message_id: newMessage.id,
        last_updated_at: new Date(),
        updated_at: new Date(),
      });

    logger.info(`Created new dashboard message ${newMessage.id} in channel ${channel.name}`);
  } catch (err) {
    logger.error(`Failed to send dashboard message: ${err.message}`);
  }
}

async function forceRefreshDashboard(client, dashboardId) {
  const dashboard = await db('dashboards')
    .join('guilds', 'dashboards.guild_id', 'guilds.id')
    .join('servers', 'dashboards.server_id', 'servers.id')
    .where('dashboards.id', dashboardId)
    .select(
      'dashboards.*',
      'guilds.guild_id as discord_guild_id',
      'servers.id as srv_id',
      'servers.host',
      'servers.port',
      'servers.edition',
      'servers.name as server_name'
    )
    .first();

  if (!dashboard) return null;

  const { queryMinecraftServer } = require('../minecraft/minecraft-query');
  const status = await queryMinecraftServer(dashboard.host, dashboard.port, dashboard.edition);

  const server = {
    id: dashboard.srv_id,
    host: dashboard.host,
    port: dashboard.port,
    edition: dashboard.edition,
    name: dashboard.server_name,
    last_polled_at: null,
    last_online: null,
  };

  await updateSingleDashboard(client, dashboard, server, status);
  return status;
}

module.exports = { shouldUpdate, updateDashboards, forceRefreshDashboard };
