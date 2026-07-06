const { EmbedBuilder } = require('discord.js');
const db = require('../../database/connection');
const logger = require('../../utils/logger');
const { COLORS, EMOJIS } = require('../../utils/constants');

module.exports = {
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guildId = interaction.guildId;
    const tzString = interaction.options.getString('timezone').trim();

    let isValidTz = false;
    try {

      Intl.DateTimeFormat(undefined, { timeZone: tzString });
      isValidTz = true;
    } catch (e) {
      isValidTz = false;
    }

    if (!isValidTz) {
      return interaction.editReply({
        content: `${EMOJIS.CROSS} Invalid timezone identifier: \`${tzString}\`.\nExamples: \`UTC\`, \`America/New_York\`, \`Europe/London\`, \`Asia/Kolkata\`, \`Australia/Sydney\`.`,
      });
    }

    try {

      let guild = await db('guilds').where('guild_id', guildId).first();
      if (!guild) {

        const [insertedId] = await db('guilds').insert({
          guild_id: guildId,
          guild_name: interaction.guild.name,
          premium: false,
          created_at: new Date(),
          updated_at: new Date(),
        });
        guild = { id: insertedId };
      }

      const existingSetting = await db('settings')
        .where({ guild_id: guild.id, key: 'timezone' })
        .first();

      if (existingSetting) {
        await db('settings')
          .where('id', existingSetting.id)
          .update({
            value: tzString,
            updated_at: new Date(),
          });
      } else {
        await db('settings').insert({
          guild_id: guild.id,
          key: 'timezone',
          value: tzString,
          created_at: new Date(),
          updated_at: new Date(),
        });
      }

      const embed = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setTitle(`${EMOJIS.CHECK} Timezone Updated`)
        .setDescription(`Guild timezone has been set to **${tzString}**.\nAll future reports and time calculations will use this timezone.`)
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      logger.info(`Set timezone to ${tzString} for guild ${interaction.guild.name} (${guildId})`);
    } catch (err) {
      logger.error(`Timezone command error: ${err.message}`);
      await interaction.editReply({
        content: `${EMOJIS.CROSS} Failed to update timezone setting.`,
      });
    }
  },
};
