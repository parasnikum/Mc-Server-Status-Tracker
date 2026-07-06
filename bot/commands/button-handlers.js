const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');
const { forceRefreshDashboard } = require('../../services/dashboard-updater');
const { timeAgo } = require('../../utils/time-utils');

async function handleRefreshButton(interaction, serverId) {
  await interaction.deferUpdate();

  try {
    const guildRecord = await db('guilds').where('guild_id', interaction.guildId).first();
    if (!guildRecord) return;

    const dashboard = await db('dashboards')
      .where({ server_id: serverId, guild_id: guildRecord.id })
      .first();

    if (!dashboard) {
      return interaction.followUp({ content: `${EMOJIS.CROSS} Dashboard not found.`, ephemeral: true });
    }

    await forceRefreshDashboard(interaction.client, dashboard.id);
  } catch (err) {
    logger.error(`Refresh button error: ${err.message}`);
  }
}

async function handleHistoryButton(interaction, serverId) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const server = await db('servers').where('id', serverId).first();
    if (!server) {
      return interaction.editReply({ content: `${EMOJIS.CROSS} Server not found.` });
    }

    const incidents = await db('incidents')
      .where('server_id', serverId)
      .orderBy('started_at', 'desc')
      .limit(10)
      .select('type', 'started_at', 'ended_at', 'details');

    const displayName = server.name || `${server.host}:${server.port}`;

    const embed = new EmbedBuilder()
      .setColor(COLORS.INFO)
      .setTitle(`${EMOJIS.CHART} History — ${displayName}`);

    if (incidents.length > 0) {
      const incidentLines = incidents.map((inc) => {
        const icons = {
          offline: '🔴',
          restart: '🟠',
          version_change: '🏷️',
          motd_change: '💬',
          favicon_change: '🖼️',
        };
        const icon = icons[inc.type] || '📋';
        const label = inc.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        let detail = '';
        try {
          const parsed = JSON.parse(inc.details);
          if (inc.type === 'version_change') {
            detail = ` (${parsed.old_version} → ${parsed.new_version})`;
          } else if (inc.type === 'restart') {
            detail = ` (${Math.round(parsed.downtime_ms / 1000)}s downtime)`;
          }
        } catch (e) {}
        return `${icon} ${timeAgo(inc.started_at)} — **${label}**${detail}`;
      });

      embed.addFields({
        name: '⚡  Recent Events',
        value: incidentLines.join('\n'),
        inline: false,
      });
    } else {
      embed.setDescription('No events recorded yet. Check back soon!');
    }

    embed.setFooter({ text: 'Showing the last 10 events' });

    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    logger.error(`History button error: ${err.message}`);
    await interaction.editReply({ content: `${EMOJIS.CROSS} Failed to load history.` });
  }
}

async function handleFavoriteButton(interaction, serverId) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const userId = interaction.user.id;
    const guildRecord = await db('guilds').where('guild_id', interaction.guildId).first();
    if (!guildRecord) {
      return interaction.editReply({ content: `${EMOJIS.CROSS} Guild not found.` });
    }

    const server = await db('servers').where('id', serverId).first();
    if (!server) {
      return interaction.editReply({ content: `${EMOJIS.CROSS} Server not found.` });
    }

    const existing = await db('favorites')
      .where({ user_id: userId, server_id: serverId, guild_id: guildRecord.id })
      .first();

    if (existing) {
      await db('favorites').where('id', existing.id).del();

      const embed = new EmbedBuilder()
        .setColor(COLORS.WARNING)
        .setTitle(`${EMOJIS.STAR} Unfavorited`)
        .setDescription(`You will no longer receive alerts for **${server.name || server.host}**.`);

      await interaction.editReply({ embeds: [embed] });
    } else {
      await db('favorites').insert({
        user_id: userId,
        server_id: serverId,
        guild_id: guildRecord.id,
        created_at: new Date(),
      });

      const embed = new EmbedBuilder()
        .setColor(COLORS.PREMIUM)
        .setTitle(`${EMOJIS.STAR_FILLED} Favorited!`)
        .setDescription(`You will receive alerts when **${server.name || server.host}** goes online/offline.`);

      await interaction.editReply({ embeds: [embed] });
    }
  } catch (err) {
    logger.error(`Favorite button error: ${err.message}`);
    await interaction.editReply({ content: `${EMOJIS.CROSS} Failed to update favorite.` });
  }
}

module.exports = { handleRefreshButton, handleHistoryButton, handleFavoriteButton };
