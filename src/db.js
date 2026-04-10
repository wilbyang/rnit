/**
 * Repository layer — all SQLite access lives here.
 * The rest of the app never imports expo-sqlite directly.
 */
import * as SQLite from 'expo-sqlite';

let _db = null;

async function getDb() {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('app.db');
  await _db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS bookmarks (
      id       INTEGER PRIMARY KEY,
      title    TEXT    NOT NULL,
      body     TEXT    NOT NULL,
      saved_at INTEGER NOT NULL
    );
  `);
  return _db;
}

export const bookmarkRepository = {
  async add(post) {
    const db = await getDb();
    await db.runAsync(
      'INSERT OR IGNORE INTO bookmarks (id, title, body, saved_at) VALUES (?, ?, ?, ?)',
      [post.id, post.title, post.body, Date.now()]
    );
  },

  async remove(id) {
    const db = await getDb();
    await db.runAsync('DELETE FROM bookmarks WHERE id = ?', [id]);
  },

  async getAll() {
    const db = await getDb();
    return db.getAllAsync('SELECT * FROM bookmarks ORDER BY saved_at DESC');
  },

  async getIds() {
    const db = await getDb();
    const rows = await db.getAllAsync('SELECT id FROM bookmarks');
    return new Set(rows.map((r) => r.id));
  },
};
