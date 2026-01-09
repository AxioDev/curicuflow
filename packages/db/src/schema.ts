import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  real,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/**
 * Custom vector type for pgvector
 * Drizzle doesn't have built-in vector support, so we use a custom type
 */
const vector = (name: string, dimensions: number) => {
  return text(name).$type<number[]>();
};

// ============================================
// ENUMS
// ============================================

export const localeEnum = pgEnum('locale', ['fr-FR', 'en-US']);

export const chunkTypeEnum = pgEnum('chunk_type', [
  'experience',
  'skill',
  'education',
  'summary',
  'project',
  'certification',
  'language',
  'other',
]);

export const applicationStatusEnum = pgEnum('application_status', [
  'draft',
  'generated',
  'sent',
  'interview',
  'rejected',
  'accepted',
]);

// ============================================
// USERS
// ============================================

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  name: varchar('name', { length: 255 }),
  preferredLocale: localeEnum('preferred_locale').default('fr-FR').notNull(),
  apiKey: varchar('api_key', { length: 64 }).unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  emailIdx: uniqueIndex('users_email_idx').on(table.email),
  apiKeyIdx: index('users_api_key_idx').on(table.apiKey),
}));

// ============================================
// USER PROFILES
// ============================================

export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  rawCvText: text('raw_cv_text'),
  parsedData: jsonb('parsed_data'),
  locale: localeEnum('locale').default('fr-FR').notNull(),
  lastAnalyzedAt: timestamp('last_analyzed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('profiles_user_id_idx').on(table.userId),
}));

// ============================================
// PROFILE CHUNKS (for RAG)
// ============================================

export const profileChunks = pgTable('profile_chunks', {
  id: uuid('id').defaultRandom().primaryKey(),
  profileId: uuid('profile_id').references(() => profiles.id, { onDelete: 'cascade' }).notNull(),
  chunkType: chunkTypeEnum('chunk_type').notNull(),
  content: text('content').notNull(),
  locale: localeEnum('locale').default('fr-FR').notNull(),
  // Store embedding as text, will be cast to vector in queries
  embedding: text('embedding'),
  embeddingModel: varchar('embedding_model', { length: 100 }),
  metadata: jsonb('metadata'),
  confidence: real('confidence').default(1.0),
  sourceReference: text('source_reference'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  profileIdIdx: index('profile_chunks_profile_id_idx').on(table.profileId),
  chunkTypeIdx: index('profile_chunks_chunk_type_idx').on(table.chunkType),
  localeIdx: index('profile_chunks_locale_idx').on(table.locale),
}));

// ============================================
// JOBS
// ============================================

export const jobs = pgTable('jobs', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  company: varchar('company', { length: 255 }),
  location: varchar('location', { length: 255 }),
  description: text('description').notNull(),
  detectedLocale: localeEnum('detected_locale').default('fr-FR').notNull(),
  sourceUrl: text('source_url'),
  normalizedData: jsonb('normalized_data'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('jobs_user_id_idx').on(table.userId),
  companyIdx: index('jobs_company_idx').on(table.company),
}));

// ============================================
// JOB CHUNKS (for RAG)
// ============================================

export const jobChunks = pgTable('job_chunks', {
  id: uuid('id').defaultRandom().primaryKey(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  chunkType: chunkTypeEnum('chunk_type').notNull(),
  content: text('content').notNull(),
  detectedLocale: localeEnum('detected_locale').default('fr-FR').notNull(),
  normalizedContent: jsonb('normalized_content'),
  embedding: text('embedding'),
  embeddingModel: varchar('embedding_model', { length: 100 }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  jobIdIdx: index('job_chunks_job_id_idx').on(table.jobId),
  localeIdx: index('job_chunks_locale_idx').on(table.detectedLocale),
}));

// ============================================
// APPLICATIONS
// ============================================

export const applications = pgTable('applications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'set null' }),
  profileId: uuid('profile_id').references(() => profiles.id, { onDelete: 'set null' }),
  status: applicationStatusEnum('status').default('draft').notNull(),
  targetLocale: localeEnum('target_locale').default('fr-FR').notNull(),
  generatedCv: text('generated_cv'),
  generatedCoverLetter: text('generated_cover_letter'),
  matchScore: real('match_score'),
  matchExplanation: jsonb('match_explanation'),
  traceability: jsonb('traceability'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('applications_user_id_idx').on(table.userId),
  jobIdIdx: index('applications_job_id_idx').on(table.jobId),
  statusIdx: index('applications_status_idx').on(table.status),
}));

// ============================================
// PROMPT TEMPLATES
// ============================================

export const promptTemplates = pgTable('prompt_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  version: integer('version').notNull(),
  locale: localeEnum('locale').default('fr-FR').notNull(),
  content: text('content').notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueNameVersionLocale: uniqueIndex('prompt_templates_name_version_locale_idx')
    .on(table.name, table.version, table.locale),
  activeIdx: index('prompt_templates_active_idx').on(table.isActive),
}));

// ============================================
// SESSIONS (for short-term memory)
// ============================================

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  locale: localeEnum('locale').default('fr-FR').notNull(),
  context: jsonb('context'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('sessions_user_id_idx').on(table.userId),
  expiresAtIdx: index('sessions_expires_at_idx').on(table.expiresAt),
}));

// ============================================
// OUTCOME FEEDBACK
// ============================================

export const outcomeFeedback = pgTable('outcome_feedback', {
  id: uuid('id').defaultRandom().primaryKey(),
  applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'cascade' }).notNull(),
  outcome: varchar('outcome', { length: 50 }).notNull(),
  feedbackText: text('feedback_text'),
  interviewStages: integer('interview_stages'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  applicationIdIdx: index('outcome_feedback_application_id_idx').on(table.applicationId),
}));

// ============================================
// TYPE EXPORTS
// ============================================

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;

export type ProfileChunk = typeof profileChunks.$inferSelect;
export type NewProfileChunk = typeof profileChunks.$inferInsert;

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;

export type JobChunk = typeof jobChunks.$inferSelect;
export type NewJobChunk = typeof jobChunks.$inferInsert;

export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;

export type PromptTemplate = typeof promptTemplates.$inferSelect;
export type NewPromptTemplate = typeof promptTemplates.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

export type OutcomeFeedback = typeof outcomeFeedback.$inferSelect;
export type NewOutcomeFeedback = typeof outcomeFeedback.$inferInsert;
