exports.up = function (knex) {
  return knex.schema.createTable('alerts', (table) => {
    table.increments('id').primary();
    table.string('user_id', 20).notNullable();
    table.integer('server_id').unsigned().notNullable()
      .references('id').inTable('servers').onDelete('CASCADE');
    table.integer('guild_id').unsigned().notNullable()
      .references('id').inTable('guilds').onDelete('CASCADE');
    table.string('channel_id', 20).nullable();
    table.enum('alert_type', [
      'online',
      'offline',
      'restart',
      'version_change',
      'motd_change',
      'player_milestone',
    ]).notNullable();
    table.boolean('enabled').notNullable().defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['user_id', 'server_id', 'alert_type']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('alerts');
};
