exports.up = function (knex) {
  return knex.schema.createTable('servers', (table) => {
    table.increments('id').primary();
    table.string('host', 255).notNullable();
    table.integer('port').notNullable().defaultTo(25565);
    table.enum('edition', ['java', 'bedrock']).notNullable().defaultTo('java');
    table.string('name', 255).nullable();
    table.boolean('active').notNullable().defaultTo(true);

    table.boolean('last_online').nullable();
    table.integer('last_players_online').nullable();
    table.integer('last_players_max').nullable();
    table.integer('last_latency').nullable();
    table.string('last_version', 100).nullable();
    table.text('last_motd').nullable();
    table.string('last_favicon_hash', 64).nullable();
    table.timestamp('last_polled_at').nullable();

    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.unique(['host', 'port']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('servers');
};
