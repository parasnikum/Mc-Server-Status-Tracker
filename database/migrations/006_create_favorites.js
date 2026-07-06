exports.up = function (knex) {
  return knex.schema.createTable('favorites', (table) => {
    table.increments('id').primary();
    table.string('user_id', 20).notNullable();
    table.integer('server_id').unsigned().notNullable()
      .references('id').inTable('servers').onDelete('CASCADE');
    table.integer('guild_id').unsigned().notNullable()
      .references('id').inTable('guilds').onDelete('CASCADE');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['user_id', 'server_id', 'guild_id']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('favorites');
};
