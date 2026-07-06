require('dotenv').config();

module.exports = {
  development: {
    client: 'mysql2',
    connection: {
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306'),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'mc_status_bot',
    },
    pool: {
      min: 0,
      max: 10,
      idleTimeoutMillis: 30000,
    },
    migrations: {
      directory: './database/migrations',
      tableName: 'knex_migrations',
    },
  },

  production: {
    client: 'mysql2',
    connection: {
      host: process.env.MYSQL_HOST,
      port: parseInt(process.env.MYSQL_PORT || '3306'),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
    },
    pool: {
      min: 0,
      max: 20,
      idleTimeoutMillis: 30000,
    },
    migrations: {
      directory: './database/migrations',
      tableName: 'knex_migrations',
    },
  },
};
