/**
 * @curicuflow/db
 *
 * Database client and schema for CuricuFlow
 * Uses PostgreSQL with pgvector for vector similarity search
 */

// Schema exports
export * from './schema.js';

// Client exports
export {
  getPool,
  getDb,
  closePool,
  executeRaw,
  vectorSearch,
  storeEmbedding,
  type Database,
} from './client.js';

// Re-export drizzle-orm operators to avoid version conflicts
export { eq, and, or, gt, lt, gte, lte, ne, desc, asc, sql, inArray, notInArray, isNull, isNotNull } from 'drizzle-orm';
