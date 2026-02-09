import { Database } from 'bun:sqlite';
import path from 'path';
import fs from 'fs';

const DB_PATH_RAW = process.env.DB_PATH || 'osati.db';
const DB_PATH = path.resolve(process.cwd(), DB_PATH_RAW);

console.log('--------------------------------------------------');
console.log(`📡 DATABASE CONFIGURATION`);
console.log(`   - Raw Path:  ${DB_PATH_RAW}`);
console.log(`   - Full Path: ${DB_PATH}`);

if (fs.existsSync(DB_PATH)) {
    const stats = fs.statSync(DB_PATH);
    console.log(`   - Status:    FOUND (${(stats.size / 1024).toFixed(1)} KB)`);
} else {
    console.log(`   - Status:    NOT FOUND (Will create new)`);
}
console.log('--------------------------------------------------');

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
      is_valid BOOLEAN DEFAULT 1,
      series_id TEXT,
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

    db.run(`
    CREATE TABLE IF NOT EXISTS download_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      image_id INTEGER NOT NULL,
      downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(image_id) REFERENCES images(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS annotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      geometry JSON NOT NULL,
      properties JSON,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // --- Migrations ---



  // v0.6.0: Ensure collections.is_public exists
  try {
    const tableInfo = db.query("PRAGMA table_info(collections)").all() as any[];
    const hasIsPublic = tableInfo.some(col => col.name === 'is_public');
    
    if (!hasIsPublic) {
      console.log('Migration [v0.6]: Adding is_public column to collections table...');
      db.run("ALTER TABLE collections ADD COLUMN is_public BOOLEAN DEFAULT 0");
    }
  } catch (error) {
    console.error('Migration [v0.6] Failed (is_public):', error);
  }

  // v0.6.0: Create Statistics Views for Dashboard
  try {
    // View: Daily Uploads/Collection Trend
    db.run(`
      CREATE VIEW IF NOT EXISTS stats_daily_counts AS
      SELECT 
        date(created_at) as date, 
        count(*) as count 
      FROM images 
      GROUP BY date(created_at)
    `);

    // View: Distribution by Satellite Platform
    db.run(`
      CREATE VIEW IF NOT EXISTS stats_by_platform AS
      SELECT 
        COALESCE(json_extract(metadata, '$.platform'), 'unknown') as platform, 
        count(*) as count 
      FROM images 
      GROUP BY platform
    `);
    console.log('Migration [v0.6]: Statistics views verified.');
  } catch (error) {
    console.error('Migration [v0.6] Failed (views):', error);
  }

  // v0.7.0: Add is_valid to images
  try {
    const tableInfo = db.query("PRAGMA table_info(images)").all() as any[];
    const hasIsValid = tableInfo.some(col => col.name === 'is_valid');
    
    if (!hasIsValid) {
      console.log('Migration [v0.7]: Adding is_valid column to images table...');
      db.run("ALTER TABLE images ADD COLUMN is_valid BOOLEAN DEFAULT 1");
    }
  } catch (error) {
    console.error('Migration [v0.7] Failed (is_valid):', error);
  }

  // v0.9.0: Ensure annotations table exists
  try {
    const tableExists = db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='annotations'").get();
    if (!tableExists) {
      console.log('Migration [v0.9]: Creating annotations table...');
      // It was already created by initDB above if not exists, but this block is for consistency and logging.
      // If it somehow failed or we are adding it here specifically:
      db.run(`
        CREATE TABLE IF NOT EXISTS annotations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          geometry JSON NOT NULL,
          properties JSON,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id)
        )
      `);
    }
  } catch (error) {
    console.error('Migration [v0.9] Failed (annotations):', error);
  }
  
  // v0.10.0: Add series_id to images
  try {
    const tableInfo = db.query("PRAGMA table_info(images)").all() as any[];
    const hasSeriesId = tableInfo.some(col => col.name === 'series_id');
    
    if (!hasSeriesId) {
      console.log('Migration [v0.10]: Adding series_id column to images table...');
      db.run("ALTER TABLE images ADD COLUMN series_id TEXT");
    }
  } catch (error) {
    console.error('Migration [v0.10] Failed (series_id):', error);
  }

  // v0.11.0: Create api_keys table
  try {
    const tableExists = db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='api_keys'").get();
    if (!tableExists) {
      console.log('Migration [v0.11]: Creating api_keys table...');
      db.run(`
        CREATE TABLE IF NOT EXISTS api_keys (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          key_hash TEXT UNIQUE NOT NULL,
          prefix TEXT NOT NULL,
          name TEXT,
          status TEXT CHECK(status IN ('active', 'revoked')) DEFAULT 'active',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_used_at DATETIME,
          FOREIGN KEY(user_id) REFERENCES users(id)
        )
      `);
    }
  } catch (error) {
    console.error('Migration [v0.11] Failed (api_keys):', error);
  }
  
  const imageCount = db.query("SELECT count(*) as count FROM images").get() as { count: number };
  console.log(`✅ Database Initialized. (Total Images: ${imageCount.count})`);

}

export const DB = db;
