const { EmbedBuilder } = require('discord.js');
const { COLORS, EMOJIS } = require('../../utils/constants');

module.exports = {
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.INFO)
      .setTitle(`${EMOJIS.CUBE} Minecraft Status Bot`)
      .setDescription('Real-time Minecraft server monitoring with beautiful live dashboards.')
      .addFields(
        {
          name: '🚀  Getting Started',
          value: [
            '`/server add <host>` — Add a server to monitor',
            '`/server dashboard` — Create a live dashboard',
            '`/server refresh` — Force refresh the dashboard',
            '`/server remove <host>` — Stop monitoring a server',
          ].join('\n'),
          inline: false,
        },
        {
          name: '📊  Features',
          value: [
            '• **Live Dashboard** — Auto-updating status embed',
            '• **Smart Updates** — Only updates when data changes',
            '• **Player Counter** — Real-time player count with bar',
            '• **Ping Monitor** — Color-coded latency indicator',
            '• **Uptime Tracking** — Daily uptime percentage',
            '• **Restart Detection** — Automatic downtime alerts',
            '• **Java & Bedrock** — Both editions supported',
          ].join('\n'),
          inline: false,
        },
        {
          name: '🔘  Dashboard Buttons',
          value: [
            '🔄 **Refresh** — Instantly refresh the dashboard',
            '📊 **History** — View recent server history',
            '⭐ **Favorite** — Subscribe to server alerts',
          ].join('\n'),
          inline: false,
        },
        {
          name: `${EMOJIS.DIAMOND}  Premium`,
          value: [
            '• 10-second refresh intervals',
            '• Unlimited servers & dashboards',
            '• 365-day analytics history',
            '• Custom branding & embeds',
            '• Priority monitoring',
          ].join('\n'),
          inline: false,
        },
      )
      .setFooter({ text: 'Made with ❤️ for the Minecraft community' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
