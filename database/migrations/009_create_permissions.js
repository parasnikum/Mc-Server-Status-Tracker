exports.up = function (knex) {
  return knex.schema.createTable('permissions', (table) => {
    table.increments('id').primary();
    table.integer('guild_id').unsigned().notNullable()
      .references('id').inTable('guilds').onDelete('CASCADE');
    table.enum('type', ['role', 'user']).notNullable();
    table.string('target_id', 20).notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['guild_id', 'type', 'target_id']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('permissions');
};
