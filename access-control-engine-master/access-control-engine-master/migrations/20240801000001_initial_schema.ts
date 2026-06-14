import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('tenants', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 255).notNullable();
    t.string('timezone', 64).notNullable().defaultTo('UTC');
    t.timestamps(true, true);
  });

  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('email', 255).notNullable();
    t.string('display_name', 255).notNullable();
    t.timestamps(true, true);
    t.unique(['tenant_id', 'email']);
  });

  await knex.schema.createTable('roles', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('name', 128).notNullable();
    t.uuid('parent_role_id').nullable().references('id').inTable('roles').onDelete('SET NULL');
    t.integer('priority').notNullable().defaultTo(0);
    t.timestamps(true, true);
    t.unique(['tenant_id', 'name']);
  });

  await knex.schema.createTable('permissions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('action', 128).notNullable();
    t.string('resource_type', 128).notNullable();
    t.timestamps(true, true);
    t.unique(['tenant_id', 'action', 'resource_type']);
  });

  await knex.schema.createTable('role_permissions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.uuid('permission_id').notNullable().references('id').inTable('permissions').onDelete('CASCADE');
    t.enum('effect', ['grant', 'deny']).notNullable();
    t.timestamps(true, true);
    t.unique(['role_id', 'permission_id']);
  });

  await knex.schema.createTable('resources', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('resource_type', 128).notNullable();
    t.string('external_id', 255).notNullable();
    t.boolean('deleted').notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.unique(['tenant_id', 'resource_type', 'external_id']);
  });

  await knex.schema.createTable('role_assignments', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.uuid('resource_id').nullable().references('id').inTable('resources').onDelete('CASCADE');
    t.timestamps(true, true);
    t.unique(['user_id', 'role_id', 'resource_id']);
  });

  await knex.schema.createTable('resource_permissions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('resource_id').notNullable().references('id').inTable('resources').onDelete('CASCADE');
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('action', 128).notNullable();
    t.enum('effect', ['grant', 'deny']).notNullable();
    t.timestamps(true, true);
    t.unique(['resource_id', 'user_id', 'action']);
  });

  await knex.schema.createTable('policies', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    t.string('name', 255).notNullable();
    t.enum('effect', ['grant', 'deny']).notNullable();
    t.string('permission_action', 128).notNullable();
    t.string('permission_resource_type', 128).notNullable();
    t.jsonb('conditions').notNullable().defaultTo('{}');
    t.timestamp('starts_at').nullable();
    t.timestamp('ends_at').nullable();
    t.boolean('active').notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('audit_logs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('tenant_id').notNullable();
    t.string('event_type', 64).notNullable();
    t.uuid('actor_user_id').nullable();
    t.uuid('target_user_id').nullable();
    t.uuid('resource_id').nullable();
    t.string('action', 128).nullable();
    t.enum('decision', ['allow', 'deny']).nullable();
    t.text('reason').nullable();
    t.jsonb('metadata').notNullable().defaultTo('{}');
    t.string('checksum', 64).notNullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.raw('CREATE INDEX idx_audit_tenant_created ON audit_logs (tenant_id, created_at DESC)');
  await knex.schema.raw('CREATE INDEX idx_role_parent ON roles (parent_role_id)');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('audit_logs');
  await knex.schema.dropTableIfExists('policies');
  await knex.schema.dropTableIfExists('resource_permissions');
  await knex.schema.dropTableIfExists('role_assignments');
  await knex.schema.dropTableIfExists('resources');
  await knex.schema.dropTableIfExists('role_permissions');
  await knex.schema.dropTableIfExists('permissions');
  await knex.schema.dropTableIfExists('roles');
  await knex.schema.dropTableIfExists('users');
  await knex.schema.dropTableIfExists('tenants');
}
