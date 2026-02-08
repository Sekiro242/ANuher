import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from '@shared/schema';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqlite = new Database(path.join(dataDir, 'sqlite.db'));
export const db = drizzle(sqlite, { schema });

// Initialize tables manually since we can't use drizzle-kit push with forbidden config
// Users table
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    avatar TEXT
  );
`);

// Messages table
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT,
    image_url TEXT,
    reply_to_id INTEGER,
    created_at INTEGER NOT NULL
  );
`);

// Explicit check for reply_to_id column (migration for existing dbs)
try {
  sqlite.exec(`ALTER TABLE messages ADD COLUMN reply_to_id INTEGER;`);
} catch (e) {
  // Column likely already exists
}
