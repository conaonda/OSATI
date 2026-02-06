import { Database } from 'bun:sqlite';

const DB_PATH = process.env.DB_PATH || 'osati.db';
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrency
db.query('PRAGMA journal_mode = WAL;').run();

export function initDB() {
  console.log('Initializing Database...');
  
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      password TEXT,
      name TEXT,
      country TEXT,
      language TEXT,
      provider TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT UNIQUE NOT NULL,
      type TEXT CHECK(type IN ('cog', 'stac')) NOT NULL,
      title TEXT,
      metadata JSON,
      thumbnail_url TEXT,
      added_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_validated_at DATETIME
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      is_public BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS collection_items (
      collection_id INTEGER,
      image_id INTEGER,
      PRIMARY KEY (collection_id, image_id),
      FOREIGN KEY(collection_id) REFERENCES collections(id),
      FOREIGN KEY(image_id) REFERENCES images(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS stars (
      user_id TEXT,
      image_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, image_id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(image_id) REFERENCES images(id)
    )
  `);
  
  console.log('Database Initialized.');
}

export const DB = db;
