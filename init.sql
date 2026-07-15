CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT UNIQUE NOT NULL,
  language TEXT DEFAULT 'javascript',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE ops (
  collection VARCHAR(255) NOT NULL,
  doc_id VARCHAR(255) NOT NULL,
  version INTEGER NOT NULL,
  operation JSONB NOT NULL,
  PRIMARY KEY (collection, doc_id, version)
);

CREATE TABLE snapshots (
  collection VARCHAR(255) NOT NULL,
  doc_id VARCHAR(255) NOT NULL,
  doc_type VARCHAR(255),
  version INTEGER NOT NULL,
  data JSONB,
  metadata JSONB,
  PRIMARY KEY (collection, doc_id)
);
