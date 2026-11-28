import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const platformUsers = pgTable('platform_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('superadmin'),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const schools = pgTable('schools', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  level: text('level').notNull().default('SMA'),
  accreditation: text('accreditation').notNull().default('A (Unggul)'),
  address: text('address').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  principalName: text('principal_name').notNull(),
  accentColor: text('accent_color').notNull().default('#1E3A8A'),
  planTier: text('plan_tier').notNull().default('Pro'),
  studentQuota: integer('student_quota').notNull().default(500),
  status: text('status').notNull().default('Aktif'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const schoolAdmins = pgTable('school_admins', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull().default('admin'),
  passwordHash: text('password_hash').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const schoolWorkspaces = pgTable('school_workspaces', {
  schoolId: integer('school_id')
    .primaryKey()
    .references(() => schools.id, { onDelete: 'cascade' }),
  stateJson: jsonb('state_json').notNull(),
  version: integer('version').notNull().default(1),
  studentCount: integer('student_count').notNull().default(0),
  teacherCount: integer('teacher_count').notNull().default(0),
  articleCount: integer('article_count').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const platformAuditLogs = pgTable('platform_audit_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  targetSchoolName: text('target_school_name').notNull(),
  detail: text('detail').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const schoolsRelations = relations(schools, ({ many, one }) => ({
  admins: many(schoolAdmins),
  workspace: one(schoolWorkspaces, {
    fields: [schools.id],
    references: [schoolWorkspaces.schoolId],
  }),
}));

export const schoolAdminsRelations = relations(schoolAdmins, ({ one }) => ({
  school: one(schools, {
    fields: [schoolAdmins.schoolId],
    references: [schools.id],
  }),
}));

export const schoolWorkspacesRelations = relations(schoolWorkspaces, ({ one }) => ({
  school: one(schools, {
    fields: [schoolWorkspaces.schoolId],
    references: [schools.id],
  }),
}));
