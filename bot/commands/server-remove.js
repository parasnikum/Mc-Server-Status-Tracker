const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const host = interaction.options.getString('host');
    const guildId = interaction.guildId;

    const guild = await db('guilds').where('guild_id', guildId).first();
    if (!guild) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Guild not found. Please add a server first.`,
      });
    }

    const server = await db('servers')
      .where('host', host)
      .first();

    if (!server) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Server \`${host}\` not found. Check the hostname.`,
      });
    }

    const dashboard = await db('dashboards')
      .where({ server_id: server.id, guild_id: guild.id })
      .first();

    if (!dashboard) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Server \`${host}\` is not being monitored in this guild.`,
      });
    }

    if (dashboard.message_id) {
      try {
        const channel = interaction.guild.channels.cache.get(dashboard.channel_id);
        if (channel) {
          const message = await channel.messages.fetch(dashboard.message_id);
          await message.delete();
        }
      } catch (err) {

        logger.debug(`Could not delete dashboard message: ${err.message}`);
      }
    }

    await db('dashboards')
      .where('id', dashboard.id)
      .del();

    await db('favorites')
      .where({ server_id: server.id, guild_id: guild.id })
      .del();

    await db('alerts')
      .where({ server_id: server.id, guild_id: guild.id })
      .del();

    const otherDashboards = await db('dashboards')
      .where('server_id', server.id)
      .count('* as count')
      .first();

    if (otherDashboards.count === 0) {
      await db('servers')
        .where('id', server.id)
        .update({ active: false, updated_at: new Date() });
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle(`${EMOJIS.CHECK} Server Removed`)
      .setDescription(`\`${host}\` has been removed from monitoring.`)
      .setFooter({ text: 'Dashboard message has been cleaned up.' });

    await interaction.editReply({ embeds: [embed] });
    logger.info(`Server removed: ${host} from guild ${interaction.guild.name}`);
  },
};
