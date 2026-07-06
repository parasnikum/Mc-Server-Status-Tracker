const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');
const { buildDashboardEmbed } = require('../../services/embed-builder');
const { queryMinecraftServer } = require('../../minecraft/minecraft-query');

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guildId = interaction.guildId;
    const hostOption = interaction.options.getString('host');
    const channelOption = interaction.options.getChannel('channel') || interaction.channel;

    let guild = await db('guilds').where('guild_id', guildId).first();
    if (!guild) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Please add a server first using \`/server add\`.`,
      });
    }

    let server;
    if (hostOption) {
      server = await db('servers').where('host', hostOption).first();
      if (!server) {
        return interaction.editReply({
          content: `${EMOJIS.CROSS} Server \`${hostOption}\` not found. Add it first with \`/server add\`.`,
        });
      }
    } else {

      const dashboard = await db('dashboards')
        .where('guild_id', guild.id)
        .first();

      if (dashboard) {
        server = await db('servers').where('id', dashboard.server_id).first();
      } else {

        const anyServer = await db('servers')
          .where('active', true)
          .first();

        if (!anyServer) {
          return interaction.editReply({
            content: `${EMOJIS.CROSS} No servers found. Add one with \`/server add <host>\`.`,
          });
        }
        server = anyServer;
      }
    }

    const botPermissions = channelOption.permissionsFor(interaction.guild.members.me);
    if (!botPermissions.has([
      PermissionsBitField.Flags.SendMessages,
      PermissionsBitField.Flags.EmbedLinks,
    ])) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} I need **Send Messages** and **Embed Links** permissions in ${channelOption}.`,
      });
    }

    let dashboard = await db('dashboards')
      .where({ server_id: server.id, guild_id: guild.id })
      .first();

    if (dashboard && dashboard.message_id) {
      try {
        const oldChannel = interaction.guild.channels.cache.get(dashboard.channel_id);
        if (oldChannel) {
          const oldMessage = await oldChannel.messages.fetch(dashboard.message_id);
          await oldMessage.delete();
        }
      } catch (err) {
        logger.debug(`Could not delete old dashboard message: ${err.message}`);
      }
    }

    const status = await queryMinecraftServer(server.host, server.port, server.edition);

    const embedData = await buildDashboardEmbed(server, status);

    const dashboardMessage = await channelOption.send(embedData);

    if (dashboard) {

      await db('dashboards')
        .where('id', dashboard.id)
        .update({
          channel_id: channelOption.id,
          message_id: dashboardMessage.id,
          last_updated_at: new Date(),
          updated_at: new Date(),
        });
    } else {

      await db('dashboards').insert({
        server_id: server.id,
        guild_id: guild.id,
        channel_id: channelOption.id,
        message_id: dashboardMessage.id,
        refresh_interval: 30,
        last_updated_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    const successEmbed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle(`${EMOJIS.CHECK} Dashboard Created`)
      .setDescription(`Live status dashboard for \`${server.host}\` is now active in ${channelOption}.`)
      .addFields({
        name: '🔄 Auto-Update',
        value: 'The dashboard will automatically update every 30 seconds when changes are detected.',
        inline: false,
      })
      .setFooter({ text: 'Tip: Pin the dashboard message for easy access!' });

    await interaction.editReply({ embeds: [successEmbed] });
    logger.info(`Dashboard created for ${server.host} in ${channelOption.name} (${interaction.guild.name})`);
  },
};
