require('dotenv').config();

const config = {

  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
  },

  database: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: parseInt(process.env.MYSQL_PORT || '3307'),
    user: process.env.MYSQL_USER || 'ticket_bot_user',
    password: process.env.MYSQL_PASSWORD || 'ticket_bot_password',
    database: process.env.MYSQL_DATABASE || 'mc_status_bot',
  },

  pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS || '30000'),

  logLevel: process.env.LOG_LEVEL || 'info',

  debug: process.env.DEBUG === 'true',
};

const required = ['discord.token', 'discord.clientId'];

for (const key of required) {
  const parts = key.split('.');
  let value = config;
  for (const part of parts) {
    value = value?.[part];
  }
  if (!value) {
    console.error(`❌ Missing required environment variable for: ${key}`);
    console.error(`   Please check your .env file. See .env.example for reference.`);
    process.exit(1);
  }
}

module.exports = config;
