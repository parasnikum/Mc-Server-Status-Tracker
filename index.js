require('dotenv').config();

const config = require('./config/config');
const logger = require('./utils/logger');
const db = require('./database/connection');

const client = require('./bot/client');
const { registerCommands } = require('./bot/registerCommands');

const readyEvent = require('./bot/events/ready');
const interactionCreateEvent = require('./bot/events/interactionCreate');
const guildCreateEvent = require('./bot/events/guildCreate');

async function main() {
  logger.info('🧊 Minecraft Status Bot starting...');

  try {
    await db.raw('SELECT 1');
    logger.info('✅ MySQL connection successful');
  } catch (err) {
    logger.error(`❌ MySQL connection failed: ${err.message}`);
    logger.error('   Make sure MySQL is running and .env is configured correctly.');
    process.exit(1);
  }

  try {
    const [batch, migrations] = await db.migrate.latest();
    if (migrations.length > 0) {
      logger.info(`✅ Ran ${migrations.length} MySQL migration(s) (batch ${batch})`);
      migrations.forEach(m => logger.info(`   → ${m}`));
    } else {
      logger.info('✅ MySQL database schema is up to date');
    }
  } catch (err) {
    logger.error(`❌ MySQL migration failed: ${err.message}`);
    process.exit(1);
  }

  try {
    await registerCommands();
  } catch (err) {
    logger.error(`❌ Failed to register commands: ${err.message}`);
    process.exit(1);
  }

  client.once(readyEvent.name, (...args) => readyEvent.execute(...args));
  client.on(interactionCreateEvent.name, (...args) => interactionCreateEvent.execute(...args));
  client.on(guildCreateEvent.name, (...args) => guildCreateEvent.execute(...args));

  try {
    await client.login(config.discord.token);
  } catch (err) {
    logger.error(`❌ Discord login failed: ${err.message}`);
    logger.error('   Check your DISCORD_TOKEN in .env');
    process.exit(1);
  }

  const shutdown = async (signal) => {
    logger.info(`\n${signal} received. Shutting down gracefully...`);

    const { stopPoller } = require('./services/poller');
    stopPoller();

    client.destroy();
    await db.destroy();

    logger.info('👋 Goodbye!');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  process.on('unhandledRejection', (err) => {
    logger.error(`Unhandled rejection: ${err.message}`);
    logger.error(err.stack);
  });

  process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception: ${err.message}`);
    logger.error(err.stack);
    process.exit(1);
  });
}

main();
