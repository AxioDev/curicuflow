import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { getDb, closePool, executeRaw } from './client.js';

/**
 * Run database migrations
 */
async function runMigrations() {
  console.log('Starting database migrations...');

  try {
    // Enable pgvector extension
    console.log('Enabling pgvector extension...');
    await executeRaw('CREATE EXTENSION IF NOT EXISTS vector');

    const db = getDb();

    // Run Drizzle migrations
    console.log('Running schema migrations...');
    await migrate(db, { migrationsFolder: './migrations' });

    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await closePool();
  }
}

runMigrations();
