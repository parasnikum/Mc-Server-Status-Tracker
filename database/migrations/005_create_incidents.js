exports.up = function (knex) {
  return knex.schema.createTable('incidents', (table) => {
    table.increments('id').primary();
    table.integer('server_id').unsigned().notNullable()
      .references('id').inTable('servers').onDelete('CASCADE');
    table.enum('type', [
      'offline',
      'restart',
      'version_change',
      'motd_change',
      'favicon_change',
    ]).notNullable();
    table.timestamp('started_at').defaultTo(knex.fn.now());
    table.timestamp('ended_at').nullable();
    table.text('details').nullable();

    table.index(['server_id', 'started_at']);
    table.index('type');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('incidents');
};
