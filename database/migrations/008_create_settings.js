exports.up = function (knex) {
  return knex.schema.createTable('settings', (table) => {
    table.increments('id').primary();
    table.integer('guild_id').unsigned().notNullable()
      .references('id').inTable('guilds').onDelete('CASCADE');
    table.string('key', 100).notNullable();
    table.text('value').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.unique(['guild_id', 'key']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('settings');
};
