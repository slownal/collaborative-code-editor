import { Pool } from 'pg';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://admin:secret@localhost:5432/collab_editor'
});

export async function runMigrations() {
  try {
    await pool.query(`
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
    console.log('Database schema migrations verified.');
  } catch (err: any) {
    console.error('Error verifying database schema:', err.message);
  }
}
