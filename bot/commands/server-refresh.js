const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');
const { forceRefreshDashboard } = require('../../services/dashboard-updater');

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guildId = interaction.guildId;
    const hostOption = interaction.options.getString('host');

    const guild = await db('guilds').where('guild_id', guildId).first();
    if (!guild) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} No servers configured. Use \`/server add\` first.`,
      });
    }

    let dashboardQuery = db('dashboards')
      .join('servers', 'dashboards.server_id', 'servers.id')
      .where('dashboards.guild_id', guild.id);

    if (hostOption) {
      dashboardQuery = dashboardQuery.where('servers.host', hostOption);
    }

    const dashboards = await dashboardQuery.select('dashboards.*', 'servers.host');

    if (dashboards.length === 0) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} No dashboards found. Use \`/server dashboard\` to create one.`,
      });
    }

    let refreshed = 0;
    for (const dashboard of dashboards) {
      try {
        await forceRefreshDashboard(interaction.client, dashboard.id);
        refreshed++;
      } catch (err) {
        logger.error(`Failed to refresh dashboard ${dashboard.id}: ${err.message}`);
      }
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle(`${EMOJIS.REFRESH} Dashboard Refreshed`)
      .setDescription(`Refreshed **${refreshed}** dashboard(s).`)
      .setFooter({ text: 'Data polled fresh from the server.' });

    await interaction.editReply({ embeds: [embed] });
  },
};
