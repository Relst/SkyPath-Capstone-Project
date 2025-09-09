import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import {Satellite, SatelliteRow} from "@/types/satellite";
import {fetchAllSatellites, fetchSatellitesById} from "@/services/ApiQuery";
import {get} from "node:http";



let db: SQLite.SQLiteDatabase | null = null;
// Global state management for database changes
export class DatabaseChangeNotifier {
  private static instance: DatabaseChangeNotifier;
  private listeners: Set<() => void> = new Set();
  private _hasChanged = false;

  static getInstance(): DatabaseChangeNotifier {
    if (!DatabaseChangeNotifier.instance) {
      DatabaseChangeNotifier.instance = new DatabaseChangeNotifier();
    }
    return DatabaseChangeNotifier.instance;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      console.log("Deleting Listener", listener);
      this.listeners.delete(listener)
      console.log("Remaining Listeners", this.listeners)
    };
  }

  notifyChange() {
    this._hasChanged = true;
    console.log("Notifying Listeners" , this.listeners)
    this.listeners.forEach(listener => listener());
  }

  hasChanged(): boolean {
    return this._hasChanged;
  }

  resetChangeFlag() {
    this._hasChanged = false;
  }
}
let notifier = DatabaseChangeNotifier.getInstance();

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
      wishToQuery INTEGER NOT NULL DEFAULT 1,
      lastUpdated INTEGER
    )
  `);
}

// Bulk upsert function for insert, update, or upsert operations
async function upsertSatellitesBulk(
  satellites: Satellite[],
  operation: 'insert' | 'update' | 'upsert',
  chunkSize = 200
): Promise<void> {
  if (satellites.length === 0) return;

  const operationName = operation === 'insert' ? 'Inserting' :
                       operation === 'update' ? 'Updating' : 'Upserting';

  console.log(`${operationName} ${satellites.length} satellites in chunks of ${chunkSize}...`);

  const db = await openDatabase();
  await db.runAsync('BEGIN TRANSACTION');

  try {
    for (let i = 0; i < satellites.length; i += chunkSize) {
      const chunk = satellites.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?)').join(',');
      const values: (string | number)[] = [];

      for (const s of chunk) {
        values.push(
          s.noradId,
          s.name,
          s.tle1,
          s.tle2,
          s.wishToQuery ?? 1,
          s.lastUpdated ?? Date.now()
        );
      }
      let query = `INSERT INTO Satellites (noradId, name, tle1, tle2, wishToQuery, lastUpdated)
                 VALUES ${placeholders}
                 ON CONFLICT(noradId) DO UPDATE SET
                   name = excluded.name,
                   tle1 = excluded.tle1,
                   tle2 = excluded.tle2,
                   wishToQuery = COALESCE(excluded.wishToQuery, 1),
                   lastUpdated = excluded.lastUpdated`;

      await db.runAsync(query, values);

      console.log(`${operationName.slice(0, -3)}ed chunk ${i / chunkSize + 1} / ${Math.ceil(satellites.length / chunkSize)}`);
    }

    await db.runAsync('COMMIT');
    console.log(`All satellites ${operation}ed successfully`);
    notifier.notifyChange();
  } catch (err) {
    await db.runAsync('ROLLBACK');
    console.error(`Failed to ${operation} satellites:`, err);
    throw err;
  }
}


// Insert or replace a satellite using Satellite interface
export async function insertSatellite(satellite: Satellite): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO Satellites (noradId, name, tle1, tle2, wishToQuery, lastUpdated)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [satellite.noradId, satellite.name, satellite.tle1, satellite.tle2, satellite.wishToQuery ?? 1, satellite.lastUpdated]
  );
  notifier.notifyChange();
}


/**
 * Fetch all satellites from Celestrak and store in DB
 */
export async function fetchAndStoreAllSatellites(): Promise<number> {
  console.log("Starting fetch and store of all satellites...");
  const raw = await fetchAllSatellites();

  // Map to Satellite type
  const satellites: Satellite[] = raw.map(r => ({
    noradId: r.noradId,
    name: r.name,
    tle1: r.tle1,
    tle2: r.tle2,
    wishToQuery: 1,
    lastUpdated: Date.now(),
  }));

  await insertSatellitesSimultaneously(satellites);
  console.log("All satellites stored successfully");
  return satellites.length;
}

/**
 * Fetch specific satellites by NORAD ID and store in DB
 */
export async function fetchAndStoreSatellitesById(noradIds: number[]): Promise<{ inserted : number, total: number , updated : number}> {
  const displayIds = noradIds.length > 10 ? [...noradIds.slice(0, 10), '...'] : noradIds;
  console.log('Starting fetch and store of specific satellites:', displayIds);
  const raw = await fetchSatellitesById(noradIds);

  const satellites: Satellite[] = raw.map(r => ({
    noradId: r.noradId,
    name: r.name,
    tle1: r.tle1,
    tle2: r.tle2,
    wishToQuery: 1,
    lastUpdated: Date.now(),
  }));

  let initally = await getNumberOfSatellites();

  await insertSatellitesSimultaneously(satellites);
  console.log("Specific satellites stored successfully");

  let total = await  getNumberOfSatellites();

  return {inserted : satellites.length, total : total, updated : total - initally};
}



// Query a satellite by NORAD ID - returns properly typed SatelliteTable
export async function querySatelliteById(noradId: number): Promise<SatelliteRow | null> {
  const db = await openDatabase();
  return await db.getFirstAsync<SatelliteRow>(
    `SELECT * FROM Satellites WHERE noradId = ?`,
    [noradId]
  );
}

export async function getAllSatellites(): Promise<SatelliteRow[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<SatelliteRow>(`
    SELECT * FROM Satellites
  `);
  return rows;
}


// Get NORAD IDs of satellites to query
export async function getCanQuerySatelliteIds(): Promise<number[]> {
  const db = await openDatabase();
  const satellites = await db.getAllAsync<{ noradId: number }>(
    "SELECT noradId FROM Satellites WHERE wishToQuery = 1"
  );
  return satellites.map((s) => s.noradId);
}

// Get ALL NORAD IDs of satellites
export async function getAllSatelliteIds(): Promise<number[]> {
  const db = await openDatabase();
  const satellites = await db.getAllAsync<{ noradId: number }>(
    "SELECT noradId FROM Satellites"
  );
  return satellites.map((s) => s.noradId);
}


// Get satellites that are set to query - returns full SatelliteTable objects
export async function getSatellitesToQuery(): Promise<SatelliteRow[]> {
  const db = await openDatabase();
  const result = await db.getAllAsync<SatelliteRow>(
    `SELECT * FROM Satellites WHERE wishToQuery = 1 ORDER BY noradId ASC`
  );
  return result;
}


// Get satellite count by query status
export async function getSatelliteCountByStatus(): Promise<{ total: number; toQuery: number; notToQuery: number }> {
  const db = await openDatabase();
  const totalResult = await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM Satellites`);
  const toQueryResult = await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM Satellites WHERE wishToQuery = 1`);

  const total = totalResult?.count ?? 0;
  const toQuery = toQueryResult?.count ?? 0;
  const notToQuery = total - toQuery;

  return { total, toQuery, notToQuery };
}


// Get the oldest lastUpdated timestamp from all satellites
export async function getOldestUpdatedSatellite(): Promise<number | null> {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ oldest: number }>(`SELECT MIN(lastUpdated) as oldest FROM Satellites`);
  return row?.oldest ?? null; // 0 if DB empty
}


// Get the oldest lastUpdated timestamp for filtered NORAD IDs
export async function getOldestUpdatedSatelliteFiltered(noradIds: number[]): Promise<number | null> {
  if (noradIds.length === 0) return null;

  const db = await openDatabase();
  const placeholders = noradIds.map(() => '?').join(',');
  const row = await db.getFirstAsync<{ oldest: number }>(
    `SELECT MIN(lastUpdated) as oldest FROM Satellites WHERE noradId IN (${placeholders})`,
    noradIds
  );

  return row?.oldest ?? null;
}


// Update satellites (typically used when refreshing existing data)
export async function updateSatellites(
  satellites: Satellite[],
  chunkSize = 200
): Promise<void> {
  await upsertSatellitesBulk(satellites, 'update', chunkSize);
}

// Insert satellites (typically used when adding new data)
export async function insertSatellitesSimultaneously(
  satellites: Satellite[],
  chunkSize = 200
): Promise<void> {
  await upsertSatellitesBulk(satellites, 'insert', chunkSize);
}

// Upsert satellites (insert or update - most flexible)
export async function upsertSatellites(
  satellites: Satellite[],
  chunkSize = 200
): Promise<void> {
  await upsertSatellitesBulk(satellites, 'upsert', chunkSize);
}

// Backward compatibility function for raw objects
export async function insertSatellitesSimultaneouslyRaw(
  satellites: { noradId: number; name: string; tle1: string; tle2: string }[],
  now: number,
  chunkSize = 200
): Promise<void> {
  const satelliteObjects: Satellite[] = satellites.map(s => ({
    noradId: s.noradId,
    name: s.name,
    tle1: s.tle1,
    tle2: s.tle2,
    lastUpdated: now,
    wishToQuery: 1, // Default to 1
  }));

  await upsertSatellitesBulk(satelliteObjects, 'insert', chunkSize);
}


// Set all satellites to not query
export async function setAllSatellitesToNotQuery(): Promise<void> {
  const db = await openDatabase();
  await db.runAsync("UPDATE Satellites SET wishToQuery = 0 WHERE wishToQuery != 0");
  notifier.notifyChange();
}


// Set all satellites to query
export async function setAllSatellitesToQuery(): Promise<void> {
  const db = await openDatabase();
  await db.runAsync("UPDATE Satellites SET wishToQuery = 1 WHERE wishToQuery != 1");
  notifier.notifyChange();
}


// Set specific satellites to query by NORAD IDs
export async function setSatellitesToQuery(noradIds: number[], query: number): Promise<void> {
  if (noradIds.length === 0) return;

  const db = await openDatabase();
  const placeholders = noradIds.map(() => '?').join(',');

  await db.runAsync(
    `UPDATE Satellites SET wishToQuery = ? WHERE noradId IN (${placeholders})`,
    [query, ...noradIds]
  );
  notifier.notifyChange();
}


// Delete specific satellites by NORAD IDs
export async function deleteSatellites(noradIds: number[]): Promise<void> {
  if (noradIds.length === 0) return;

  const db = await openDatabase();
  const placeholders = noradIds.map(() => '?').join(',');
  await db.runAsync(
    `DELETE FROM Satellites WHERE noradId IN (${placeholders})`,
    noradIds
  );
  notifier.notifyChange();
}

// Drop the satellites table
export async function dropSatellitesTable(): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`DROP TABLE IF EXISTS Satellites`);
  console.log('Satellites table dropped.');
  notifier.notifyChange();
}

// Delete all satellites
export async function deleteAllSatellites(): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`DELETE FROM Satellites`);
  notifier.notifyChange();
}


// Get database statistics
export async function getDatabaseStats(): Promise<{
  totalSatellites: number;
  satellitesToQuery: number;
  oldestUpdate: number;
  newestUpdate: number;
}> {
  const db = await openDatabase();

  const totalResult = await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM Satellites`);
  const toQueryResult = await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM Satellites WHERE wishToQuery = 1`);
  const oldestResult = await db.getFirstAsync<{ oldest: number }>(`SELECT MIN(lastUpdated) as oldest FROM Satellites`);
  const newestResult = await db.getFirstAsync<{ newest: number }>(`SELECT MAX(lastUpdated) as newest FROM Satellites`);

  return {
    totalSatellites: totalResult?.count ?? 0,
    satellitesToQuery: toQueryResult?.count ?? 0,
    oldestUpdate: oldestResult?.oldest ?? 0,
    newestUpdate: newestResult?.newest ?? 0
  };
}


export async function getNumberOfSatellites(): Promise<number> {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM Satellites`
  );
  return row?.count ?? 0;
}
