import { Pool } from 'pg';

const isProductionCloud = process.env.DATABASE_URL && 
  !process.env.DATABASE_URL.includes('localhost') && 
  !process.env.DATABASE_URL.includes('postgres:5432');

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://admin:secret@localhost:5432/collab_editor',
  ssl: isProductionCloud ? { rejectUnauthorized: false } : undefined
});

export async function runMigrations() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        display_name TEXT NOT NULL,
        color TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS rooms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        room_code TEXT UNIQUE NOT NULL,
        language TEXT DEFAULT 'javascript',
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS ops (
        collection VARCHAR(255) NOT NULL,
        doc_id VARCHAR(255) NOT NULL,
        version INTEGER NOT NULL,
        operation JSONB NOT NULL,
        PRIMARY KEY (collection, doc_id, version)
      );
      CREATE TABLE IF NOT EXISTS snapshots (
        collection VARCHAR(255) NOT NULL,
        doc_id VARCHAR(255) NOT NULL,
        doc_type VARCHAR(255),
        version INTEGER NOT NULL,
        data JSONB,
        metadata JSONB,
        PRIMARY KEY (collection, doc_id)
      );
      ALTER TABLE snapshots ADD COLUMN IF NOT EXISTS metadata JSONB;
      ALTER TABLE snapshots ALTER COLUMN doc_type DROP NOT NULL;
      ALTER TABLE snapshots ALTER COLUMN data DROP NOT NULL;
    `);
    console.log('Database schema migrations (users, rooms, ops, snapshots) verified successfully.');
  } catch (err: any) {
    console.error('Error verifying database schema:', err.message);
  }
}
