const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { COLORS, EMOJIS } = require('../utils/constants');
const { buildBar } = require('../utils/progress-bar');
const { formatPing } = require('../utils/ping-indicator');
const { timeAgo } = require('../utils/time-utils');
const db = require('../database/connection');

async function buildDashboardEmbed(server, status, options = {}) {
  const isOnline = status.online;
  const displayName = server.name || `${server.host}:${server.port}`;
  const refreshInterval = options.refreshInterval || 30;

  const nextRefreshUnix = Math.floor((Date.now() + refreshInterval * 1000) / 1000);
  const nextRefreshStr = `<t:${nextRefreshUnix}:R>`;

  let lastRestart = null;

  try {

    const lastRestartIncident = await db('incidents')
      .where({ server_id: server.id, type: 'restart' })
      .orderBy('started_at', 'desc')
      .first();

    if (lastRestartIncident) {
      lastRestart = lastRestartIncident.started_at;
    } else {

      const lastResolvedOffline = await db('incidents')
        .where({ server_id: server.id, type: 'offline' })
        .whereNotNull('ended_at')
        .orderBy('ended_at', 'desc')
        .first();

      if (lastResolvedOffline) {
        lastRestart = lastResolvedOffline.ended_at;
      }
    }
  } catch (err) {

  }

  const embed = new EmbedBuilder();
  const files = [];

  if (isOnline) {
    embed.setColor(COLORS.ONLINE);
    embed.setTitle(`${EMOJIS.ONLINE}  ${displayName}`);
  } else {
    embed.setColor(COLORS.OFFLINE);
    embed.setTitle(`${EMOJIS.OFFLINE}  ${displayName}`);
  }

  const editionBadge = server.edition === 'bedrock' ? '`Bedrock`' : '`Java`';
  embed.setDescription(`${editionBadge}  •  \`${server.host}:${server.port}\``);

  if (isOnline && status.favicon) {
    try {
      const base64Data = status.favicon.replace(/^data:image\/png;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      const file = new AttachmentBuilder(buffer, { name: 'server-icon.png' });
      embed.setThumbnail('attachment://server-icon.png');
      files.push(file);
    } catch (e) {

    }
  }

  if (isOnline) {
    const playersOnline = status.players?.online || 0;
    const playersMax = status.players?.max || 0;
    const occupancyBar = buildBar(playersOnline, playersMax);

    embed.addFields(
      {
        name: `${EMOJIS.PLAYERS}  Players`,
        value: `**${playersOnline}** / ${playersMax}`,
        inline: true,
      },
      {
        name: '📊  Occupancy',
        value: `\`${occupancyBar}\``,
        inline: true,
      },
      {
        name: '\u200b',
        value: '\u200b',
        inline: true,
      },
      {
        name: `${EMOJIS.VERSION}  Version`,
        value: `\`${status.version || 'Unknown'}\``,
        inline: true,
      },
      {
        name: `${EMOJIS.PING}  Ping`,
        value: formatPing(status.ping),
        inline: true,
      },
      {
        name: '\u200b',
        value: '\u200b',
        inline: true,
      },
    );

    embed.addFields(
      {
        name: `${EMOJIS.CLOCK}  Last Restart`,
        value: lastRestart ? timeAgo(lastRestart) : 'None detected',
        inline: true,
      },
      {
        name: '⏱️  Next Refresh',
        value: nextRefreshStr,
        inline: true,
      },
      {
        name: '\u200b',
        value: '\u200b',
        inline: true,
      },
    );

    if (status.players?.list && status.players.list.length > 0) {
      const playerNames = status.players.list
        .slice(0, 10)
        .map(p => `\`${p.name}\``)
        .join(', ');

      const extra = status.players.list.length > 10
        ? ` *and ${status.players.list.length - 10} more...*`
        : '';

      embed.addFields({
        name: '🎮  Online Players',
        value: playerNames + extra,
        inline: false,
      });
    }

    if (status.motd) {
      embed.addFields({
        name: '💬  MOTD',
        value: `\`\`\`${status.motd.substring(0, 200)}\`\`\``,
        inline: false,
      });
    }
  } else {

    embed.addFields(
      {
        name: '🚫  Status',
        value: '**Server is currently offline**',
        inline: false,
      },
      {
        name: `${EMOJIS.CLOCK}  Last Seen`,
        value: server.last_polled_at ? timeAgo(server.last_polled_at) : 'Never',
        inline: true,
      },
      {
        name: '⏱️  Next Refresh',
        value: nextRefreshStr,
        inline: true,
      },
      {
        name: '\u200b',
        value: '\u200b',
        inline: true,
      },
    );
  }

  embed.setFooter({
    text: `Updated • ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
  });

  embed.setTimestamp();

  return {
    embeds: [embed],
    files,
    components: [],
  };
}

function buildOfflineEmbed(server) {
  const displayName = server.name || `${server.host}:${server.port}`;

  const embed = new EmbedBuilder()
    .setColor(COLORS.OFFLINE)
    .setTitle(`${EMOJIS.OFFLINE}  ${displayName}`)
    .setDescription(`\`${server.host}:${server.port}\``)
    .addFields({
      name: '🚫  Status',
      value: '**Server is currently offline or unreachable**',
      inline: false,
    })
    .setFooter({
      text: `Updated • ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
    })
    .setTimestamp();

  return { embeds: [embed], files: [], components: [] };
}

module.exports = { buildDashboardEmbed, buildOfflineEmbed };
