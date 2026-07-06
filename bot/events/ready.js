const logger = require('../../utils/logger');
const { startPoller } = require('../../services/poller');

module.exports = {
  name: 'ready',
  once: true,
  execute(client) {
    logger.info(`✅ Logged in as ${client.user.tag}`);
    logger.info(`📡 Serving ${client.guilds.cache.size} guild(s)`);

    client.user.setActivity('Minecraft Servers', { type: 3 });

    startPoller(client);
  },
};
