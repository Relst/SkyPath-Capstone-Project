import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';

let db: SQLite.SQLiteDatabase | null = null;

export async function openDatabase() {
  if (!db) {
    // Open the database
    db = await SQLite.openDatabaseAsync('satellites.db');

    // Optional: enable WAL mode
    await db.execAsync('PRAGMA journal_mode = WAL');

    // Get the file path
    console.log('documentDirectory:', FileSystem.documentDirectory);

    const dbPath = `${FileSystem.documentDirectory}SQLite/satellites.db`;
    console.log('Database file path:', dbPath);
  }
  return db;
}


// Ensure the table exists
export async function ensureDatabase(): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`
    CREATE TABLE IF NOT EXISTS Satellites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      noradId INTEGER UNIQUE,
      name TEXT,
      tle1 TEXT,
      tle2 TEXT,
      wishToQuery INTEGER DEFAULT 0,
      lastUpdated INTEGER
    )
  `);
}

// Insert or replace a satellite
export async function insertSatellite(
  noradId: number,
  name: string,
  tle1: string,
  tle2: string,
  lastUpdated: number = Date.now()
) {
  const db = await openDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO Satellites (noradId, name, tle1, tle2, lastUpdated)
     VALUES (?, ?, ?, ?, ?)`,
    [noradId, name, tle1, tle2, lastUpdated]
  );
}

// Query a satellite by NORAD ID
export async function querySatelliteById(noradId: number) {
  const db = await openDatabase();
  return await db.getFirstAsync(
    `SELECT * FROM Satellites WHERE noradId = ?`,
    [noradId]
  );
}

// Get all satellites
export async function getAllSatellites() {
  const db = await openDatabase();
  return await db.getAllAsync(`SELECT * FROM Satellites`);
}


// Get the oldest lastUpdated timestamp from all satellites
export async function getOldestUpdatedSatellite(): Promise<number> {
  const db = await openDatabase();
  const row = await db.getFirstAsync(`SELECT MIN(lastUpdated) as oldest FROM Satellites`);
  return row?.oldest ?? 0; // 0 if DB empty
}

// Get the oldest lastUpdated timestamp for filtered NORAD IDs
export async function getOldestUpdatedSatelliteFiltered(noradIds: number[]): Promise<number> {
  if (noradIds.length === 0) return 0;

  const db = await openDatabase();
  const placeholders = noradIds.map(() => '?').join(',');
  const row = await db.getFirstAsync(
    `SELECT MIN(lastUpdated) as oldest FROM Satellites WHERE noradId IN (${placeholders})`,
    noradIds
  );

  return row?.oldest ?? 0;
}


export async function insertSatellitesSimultaneously(
  satellites: { noradId: number; name: string; tle1: string; tle2: string }[],
  now: number,
  chunkSize = 200
) {
  if (satellites.length === 0) return;

  console.log(`Inserting ${satellites.length} satellites in chunks of ${chunkSize}...`);

  const db = await openDatabase();
  await db.runAsync('BEGIN TRANSACTION');

  try {
    for (let i = 0; i < satellites.length; i += chunkSize) {
      const chunk = satellites.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '(?, ?, ?, ?, ?)').join(',');
      const values: (string | number)[] = [];

      for (const s of chunk) {
        values.push(s.noradId, s.name, s.tle1, s.tle2, now);
      }

      await db.runAsync(
        `INSERT OR REPLACE INTO Satellites (noradId, name, tle1, tle2, lastUpdated) VALUES ${placeholders}`,
        values
      );

      console.log(`Inserted chunk ${i / chunkSize + 1} / ${Math.ceil(satellites.length / chunkSize)}`);
    }

    await db.runAsync('COMMIT');
    console.log('All satellites inserted successfully');
  } catch (err) {
    await db.runAsync('ROLLBACK');
    console.error('Failed to insert satellites:', err);
  }
}

