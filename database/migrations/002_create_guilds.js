exports.up = function (knex) {
  return knex.schema.createTable('guilds', (table) => {
    table.increments('id').primary();
    table.string('guild_id', 20).notNullable().unique();
    table.string('guild_name', 255).nullable();
    table.boolean('premium').notNullable().defaultTo(false);
    table.timestamp('premium_expires_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('guilds');
};
