const logger = require('../../utils/logger');
const db = require('../../database/connection');

module.exports = {
  name: 'guildCreate',
  async execute(guild) {
    logger.info(`➕ Joined guild: ${guild.name} (${guild.id})`);

    try {

      const existing = await db('guilds').where('guild_id', guild.id).first();

      if (!existing) {
        await db('guilds').insert({
          guild_id: guild.id,
          guild_name: guild.name,
          premium: false,
          created_at: new Date(),
          updated_at: new Date(),
        });
        logger.info(`Created guild record for ${guild.name}`);
      }
    } catch (err) {
      logger.error(`Failed to create guild record: ${err.message}`);
    }
  },
};
