/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
  await knex.schema.alterTable('reviews', (table) => {
    table.text('owner_improvement_text').nullable();
  });

  await knex.schema.createTable('notifications', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.integer('related_review_id').nullable().references('id').inTable('reviews').onDelete('CASCADE');
    table.string('type', 40).notNullable();
    table.string('title', 160).notNullable();
    table.text('message').notNullable();
    table.timestamp('read_at').nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.index(['user_id', 'read_at', 'created_at'], 'idx_notifications_user_read_created');
  });
}

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('notifications');
  await knex.schema.alterTable('reviews', (table) => {
    table.dropColumn('owner_improvement_text');
  });
}
