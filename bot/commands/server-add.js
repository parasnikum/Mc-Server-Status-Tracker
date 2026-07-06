const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { queryMinecraftServer } = require('../../minecraft/minecraft-query');
const { COLORS, EMOJIS, LIMITS } = require('../../utils/constants');

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const host = interaction.options.getString('host');
    const edition = interaction.options.getString('edition') || 'java';
    const port = interaction.options.getInteger('port') || (edition === 'bedrock' ? 19132 : 25565);
    const name = interaction.options.getString('name') || null;
    const guildId = interaction.guildId;


    let guild = await db('guilds').where('guild_id', guildId).first();
    if (!guild) {
      [guild] = await db('guilds')
        .insert({
          guild_id: guildId,
          guild_name: interaction.guild.name,
          premium: false,
          created_at: new Date(),
          updated_at: new Date(),
        })
        .then(() => db('guilds').where('guild_id', guildId));

      guild = await db('guilds').where('guild_id', guildId).first();
    }

    if (!guild.premium) {
      const serverCount = await db('dashboards')
        .where('guild_id', guild.id)
        .count('* as count')
        .first();

      if (serverCount.count >= LIMITS.FREE_SERVERS) {
        return interaction.editReply({
          content: `${EMOJIS.WARNING} Free tier is limited to **${LIMITS.FREE_SERVERS}** servers. Upgrade to premium for unlimited servers!`,
        });
      }
    }

    let server = await db('servers').where({ host, port }).first();

    if (server) {

      const existingDashboard = await db('dashboards')
        .where({ server_id: server.id, guild_id: guild.id })
        .first();

      if (existingDashboard) {
        return interaction.editReply({
          content: `${EMOJIS.WARNING} Server \`${host}:${port}\` is already being monitored in this guild!`,
        });
      }
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.INFO)
      .setTitle(`${EMOJIS.REFRESH} Testing Connection...`)
      .setDescription(`Checking \`${host}:${port}\` (${edition})...`);

    await interaction.editReply({ embeds: [embed] });

    const status = await queryMinecraftServer(host, port, edition);

    if (!server) {

      const [insertId] = await db('servers').insert({
        host,
        port,
        edition,
        name: name || (status.online ? (status.motd || host).substring(0, 100) : host),
        active: true,
        last_online: status.online,
        last_players_online: status.players?.online ?? 0,
        last_players_max: status.players?.max ?? 0,
        last_latency: status.ping,
        last_version: status.version,
        last_motd: (status.motd || '').substring(0, 500),
        last_favicon_hash: status.favicon_hash || null,
        last_polled_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      });

      server = await db('servers').where('id', insertId).first();
    }


    const successEmbed = new EmbedBuilder()
      .setColor(status.online ? COLORS.ONLINE : COLORS.OFFLINE)
      .setTitle(`${EMOJIS.CHECK} Server Added`)
      .setDescription(`\`${host}:${port}\` (${edition})`)
      .addFields(
        {
          name: 'Status',
          value: status.online ? `${EMOJIS.ONLINE} Online` : `${EMOJIS.OFFLINE} Offline`,
          inline: true,
        },
        {
          name: 'Players',
          value: status.online ? `${status.players?.online || 0} / ${status.players?.max || 0}` : 'N/A',
          inline: true,
        },
        {
          name: 'Version',
          value: status.version || 'Unknown',
          inline: true,
        },
      )
      .setFooter({
        text: 'Use /server dashboard to create the live status embed!',
      });

    if (name) {
      successEmbed.addFields({ name: 'Display Name', value: name, inline: true });
    }

    await interaction.editReply({ embeds: [successEmbed] });
    logger.info(`Server added: ${host}:${port} (${edition}) in guild ${interaction.guild.name}`);
  },
};
