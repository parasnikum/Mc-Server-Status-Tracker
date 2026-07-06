exports.up = function (knex) {
  return knex.schema.createTable('dashboards', (table) => {
    table.increments('id').primary();
    table.integer('server_id').unsigned().notNullable()
      .references('id').inTable('servers').onDelete('CASCADE');
    table.integer('guild_id').unsigned().notNullable()
      .references('id').inTable('guilds').onDelete('CASCADE');
    table.string('channel_id', 20).notNullable();
    table.string('message_id', 20).nullable();
    table.string('voice_channel_id', 20).nullable();
    table.integer('refresh_interval').notNullable().defaultTo(30);
    table.timestamp('last_updated_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.unique(['server_id', 'guild_id']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('dashboards');
};
