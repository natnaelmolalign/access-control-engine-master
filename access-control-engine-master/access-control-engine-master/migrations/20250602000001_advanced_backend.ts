import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('resources', (t) => {
    t.uuid('parent_resource_id').nullable().references('id').inTable('resources').onDelete('SET NULL');
  });

  await knex.schema.alterTable('policies', (t) => {
    t.text('expression').nullable();
  });

  await knex.schema.createTable('user_attributes', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('key', 128).notNullable();
    t.text('value').notNullable();
    t.unique(['user_id', 'key']);
  });

  await knex.schema.createTable('resource_attributes', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('resource_id').notNullable().references('id').inTable('resources').onDelete('CASCADE');
    t.string('key', 128).notNullable();
    t.text('value').notNullable();
    t.unique(['resource_id', 'key']);
  });

  await knex.schema.createTable('cache_invalidation_events', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.bigInteger('version').notNullable();
    t.string('reason', 255).notNullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.unique(['tenant_id', 'version']);
  });

  await knex.schema.createTable('tenant_constraints', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.enum('constraint_type', ['mutually_exclusive_roles', 'max_roles_per_user', 'requires_role']).notNullable();
    t.jsonb('config').notNullable().defaultTo('{}');
    t.boolean('active').notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('delegations', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.uuid('delegator_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('delegatee_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.uuid('resource_id').nullable().references('id').inTable('resources').onDelete('CASCADE');
    t.timestamp('starts_at').notNullable();
    t.timestamp('ends_at').notNullable();
    t.boolean('active').notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('role_snapshots', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('label', 255).notNullable();
    t.timestamp('captured_at').notNullable();
    t.jsonb('snapshot_data').notNullable();
    t.timestamps(true, true);
  });

  await knex.schema.alterTable('audit_logs', (t) => {
    t.string('previous_checksum', 64).nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('audit_logs', (t) => {
    t.dropColumn('previous_checksum');
  });
  await knex.schema.dropTableIfExists('role_snapshots');
  await knex.schema.dropTableIfExists('delegations');
  await knex.schema.dropTableIfExists('tenant_constraints');
  await knex.schema.dropTableIfExists('cache_invalidation_events');
  await knex.schema.dropTableIfExists('resource_attributes');
  await knex.schema.dropTableIfExists('user_attributes');
  await knex.schema.alterTable('policies', (t) => {
    t.dropColumn('expression');
  });
  await knex.schema.alterTable('resources', (t) => {
    t.dropColumn('parent_resource_id');
  });
}
