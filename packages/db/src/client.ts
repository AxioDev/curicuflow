import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

/**
 * Database connection pool
 */
let pool: Pool | null = null;

/**
 * Get or create database connection pool
 */
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    pool = new Pool({
      connectionString,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // Handle pool errors
    pool.on('error', (err) => {
      console.error('Unexpected database pool error:', err);
    });
  }

  return pool;
}

/**
 * Drizzle database instance with schema
 */
export function getDb() {
  return drizzle(getPool(), { schema });
}

/**
 * Type for the database instance
 */
export type Database = ReturnType<typeof getDb>;

/**
 * Close database connection pool
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/**
 * Execute raw SQL query (useful for pgvector operations)
 */
export async function executeRaw<T = unknown>(
  query: string,
  params?: unknown[]
): Promise<T[]> {
  const client = await getPool().connect();
  try {
    const result = await client.query(query, params);
    return result.rows as T[];
  } finally {
    client.release();
  }
}

/**
 * Vector similarity search using pgvector
 * Uses cosine distance for similarity
 */
export async function vectorSearch<T>(options: {
  table: string;
  embeddingColumn: string;
  queryEmbedding: number[];
  topK: number;
  locale?: string;
  additionalFilters?: string;
}): Promise<Array<T & { similarity: number }>> {
  const { table, embeddingColumn, queryEmbedding, topK, locale, additionalFilters } = options;

  const embeddingStr = `[${queryEmbedding.join(',')}]`;

  let whereClause = '';
  const conditions: string[] = [];

  if (locale) {
    conditions.push(`locale = '${locale}'`);
  }
  if (additionalFilters) {
    conditions.push(additionalFilters);
  }

  if (conditions.length > 0) {
    whereClause = `WHERE ${conditions.join(' AND ')}`;
  }

  const query = `
    SELECT *,
           1 - (${embeddingColumn}::vector <=> '${embeddingStr}'::vector) as similarity
    FROM ${table}
    ${whereClause}
    ORDER BY ${embeddingColumn}::vector <=> '${embeddingStr}'::vector
    LIMIT ${topK}
  `;

  return executeRaw<T & { similarity: number }>(query);
}

/**
 * Store embedding in database
 */
export async function storeEmbedding(
  table: string,
  id: string,
  embeddingColumn: string,
  embedding: number[]
): Promise<void> {
  const embeddingStr = `[${embedding.join(',')}]`;

  const query = `
    UPDATE ${table}
    SET ${embeddingColumn} = '${embeddingStr}'::vector
    WHERE id = $1
  `;

  await executeRaw(query, [id]);
}
