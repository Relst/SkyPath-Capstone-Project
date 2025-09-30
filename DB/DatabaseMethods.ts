import {
  SatelliteCatalogue,
  SatelliteCatalogueInsert,
  SatelliteCatalogueType, SatelliteInsert,
  Satellites,
  SatelliteType
} from "@/DB/schema";
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {inArray, sql} from "drizzle-orm";
import {fetchAllSatellites} from "@/services/ApiQuery";

export const BLOCK_SIZE = 200;

/**
/ Inserting Methods
*/

export async function upsertSatellites(
  db: ExpoSQLiteDatabase,
  satellites: SatelliteInsert[],
  CHUNK_SIZE = BLOCK_SIZE,
): Promise<void> {
  const totalRecords = satellites.length;
  if (totalRecords === 0) return;

  const startTime = Date.now();
  console.log(`Starting upsert of ${totalRecords} satellites using prepared statements`);

  await db.transaction(async (tx) => {
    // Prepare a reusable statement with placeholders
    const stmt = tx
      .insert(Satellites)
      .values({
        name: sql.placeholder("name"),
        tle1: sql.placeholder("tle1"),
        tle2: sql.placeholder("tle2"),
        noradId: sql.placeholder("noradId"),
        lastRequested: sql.placeholder("lastRequested"),
      })
      .onConflictDoUpdate({
        target: Satellites.noradId,
        set: {
          name: Satellites.name,
          tle1: Satellites.tle1,
          tle2: Satellites.tle2,
          lastRequested: Satellites.lastRequested,
        },
      })
      .prepare();

    // Insert in chunks
    for (let i = 0; i < totalRecords; i += CHUNK_SIZE) {
      const chunk = satellites.slice(i, i + CHUNK_SIZE);
      console.log(`🚀 Inserting chunk ${i / CHUNK_SIZE + 1} / ${Math.ceil(totalRecords / CHUNK_SIZE)}`);

      for (const sat of chunk) {
        stmt.run({
          name: sat.name,
          tle1: sat.tle1,
          tle2: sat.tle2,
          noradId: sat.noradId,
          lastRequested: sat.lastRequested,
        });
      }
    }
  });

  const endTime = Date.now();
  console.log(`Satellite upsert complete in ${endTime - startTime} ms`);
}

/**
 * Fetch all satellites from Celestrak and store in DB
 */
export async function fetchAndStoreAllSatellites(db : ExpoSQLiteDatabase): Promise<number> {
  console.log("Starting fetch and store of all satellites...");
  const raw = await fetchAllSatellites();

  // Map to Satellite type
  const satellites: SatelliteInsert[] = raw.map(r => ({
    noradId: r.noradId,
    name: r.name,
    tle1: r.tle1,
    tle2: r.tle2,
    lastRequested: Date.now().toString(),
  }));

  await upsertSatellites(db, satellites, 1000);
  console.log("All satellites stored successfully");
  return satellites.length;
}




export async function upsertSatelliteCatalogue(
  dbInstance: ExpoSQLiteDatabase,
  satelliteCatalogue: SatelliteCatalogueInsert[],
  CHUNK_SIZE = BLOCK_SIZE
): Promise<void> {
  const totalRecords = satelliteCatalogue.length;
  if (totalRecords === 0) return;

  const startTime = Date.now();
  console.log(`Starting upsert of ${totalRecords} satellites using prepared statements`);

  await dbInstance.transaction(async (tx) => {
    // Prepare reusable statement with placeholders
    const stmt = tx
      .insert(SatelliteCatalogue)
      .values({
        objectName: sql.placeholder("objectName"),
        objectId: sql.placeholder("objectId"),
        noradCatId: sql.placeholder("noradCatId"),
        objectType: sql.placeholder("objectType"),
        opsStatusCode: sql.placeholder("opsStatusCode"),
        owner: sql.placeholder("owner"),
        launchDate: sql.placeholder("launchDate"),
        launchSite: sql.placeholder("launchSite"),
        decayDate: sql.placeholder("decayDate"),
        period: sql.placeholder("period"),
        inclination: sql.placeholder("inclination"),
        apogee: sql.placeholder("apogee"),
        perigee: sql.placeholder("perigee"),
        rcs: sql.placeholder("rcs"),
        dataStatusCode: sql.placeholder("dataStatusCode"),
        orbitCenter: sql.placeholder("orbitCenter"),
        orbitType: sql.placeholder("orbitType"),
      })
      .onConflictDoUpdate({
        target: SatelliteCatalogue.noradCatId,
        set: {
          objectName: SatelliteCatalogue.objectName,
          objectId: SatelliteCatalogue.objectId,
          objectType: SatelliteCatalogue.objectType,
          opsStatusCode: SatelliteCatalogue.opsStatusCode,
          owner: SatelliteCatalogue.owner,
          launchDate: SatelliteCatalogue.launchDate,
          launchSite: SatelliteCatalogue.launchSite,
          decayDate: SatelliteCatalogue.decayDate,
          period: SatelliteCatalogue.period,
          inclination: SatelliteCatalogue.inclination,
          apogee: SatelliteCatalogue.apogee,
          perigee: SatelliteCatalogue.perigee,
          rcs: SatelliteCatalogue.rcs,
          dataStatusCode: SatelliteCatalogue.dataStatusCode,
          orbitCenter: SatelliteCatalogue.orbitCenter,
          orbitType: SatelliteCatalogue.orbitType,
        },
      })
      .prepare();

    // Insert in chunks
    for (let i = 0; i < totalRecords; i += CHUNK_SIZE) {
      const chunk = satelliteCatalogue.slice(i, i + CHUNK_SIZE);
      console.log(`🚀 Inserting chunk ${i / CHUNK_SIZE + 1} (${chunk.length} records)`);

      for (const sat of chunk) {
        stmt.run({
          objectName: sat.objectName,
          objectId: sat.objectId,
          noradCatId: sat.noradCatId,
          objectType: sat.objectType,
          opsStatusCode: sat.opsStatusCode,
          owner: sat.owner,
          launchDate: sat.launchDate,
          launchSite: sat.launchSite,
          decayDate: sat.decayDate,
          period: sat.period,
          inclination: sat.inclination,
          apogee: sat.apogee,
          perigee: sat.perigee,
          rcs: sat.rcs,
          dataStatusCode: sat.dataStatusCode,
          orbitCenter: sat.orbitCenter,
          orbitType: sat.orbitType,
        });
      }
    }
  });

  // Only update AsyncStorage after transaction completes
  await AsyncStorage.setItem("SatCat_LastUpdated", String(Date.now()));
  const endTime = Date.now();
  console.log(`Satellite Catalogue upsert (prepared) complete in ${endTime - startTime} ms`);
}




/**
 * Fetches the full satellite catalogue from CelesTrak as JSON
 */
export async function fetchSatelliteCatalogue(): Promise<SatelliteCatalogueInsert[]> {
  try {
    const response = await fetch("https://celestrak.org/satcat/records.php?GROUP=active&FORMAT=JSON");
    const satellites = await response.json();

    if (!Array.isArray(satellites)) {
      console.warn("Unexpected response format", satellites);
      return [];
    }

    // map to the SatelliteCatalogueType shape
    return satellites.map((sat: any) => ({
      objectName: sat.OBJECT_NAME ?? "",           // required
      objectId: sat.OBJECT_ID ?? "",               // required
      noradCatId: String(sat.NORAD_CAT_ID ?? ""),  // required, ensure string
      objectType: sat.OBJECT_TYPE ?? "",           // required
      opsStatusCode: sat.OPS_STATUS_CODE || null,  // optional → null if missing
      owner: sat.OWNER || null,                    // optional → null
      launchDate: sat.LAUNCH_DATE || null,         // optional → null
      launchSite: sat.LAUNCH_SITE || null,         // optional → null
      decayDate: sat.DECAY_DATE || null,           // optional → null
      period: sat.PERIOD != null ? parseFloat(sat.PERIOD) : null,
      inclination: sat.INCLINATION != null ? parseFloat(sat.INCLINATION) : null,
      apogee: sat.APOGEE != null ? parseFloat(sat.APOGEE) : null,
      perigee: sat.PERIGEE != null ? parseFloat(sat.PERIGEE) : null,
      rcs: sat.RCS != null ? parseFloat(sat.RCS) : null,
      dataStatusCode: sat.DATA_STATUS_CODE || null, // optional → null
      orbitCenter: sat.ORBIT_CENTER ?? "",         // required
      orbitType: sat.ORBIT_TYPE ?? "",             // required
    }));
  } catch (err) {
    console.error("Failed to fetch satellite catalogue:", err);
    return [];
  }
}




export async function fetchAndStoreSatelliteCatalogue(db : ExpoSQLiteDatabase) {
  console.log("Starting Satellite Catalogue Update")
  const satelliteData = await fetchSatelliteCatalogue();
  await upsertSatelliteCatalogue(db, satelliteData, 1000);
  console.log("Satellite Catalogue Updated")
}


export function getSatellitesByNoradIdsO(db: ExpoSQLiteDatabase, selected : number[]) {
  return db.select()
      .from(Satellites)
      .where(inArray(Satellites.noradId, selected))
      .all()
}

export function getSatellitesByNoradIdsFromCatalogue(db : ExpoSQLiteDatabase, selected: string[]) {
  return db.select()
      .from(SatelliteCatalogue)
      .where(inArray(SatelliteCatalogue.noradCatId, selected))
      .all()
}

// New method to get satellites by NORAD IDs with their details
export async function getSatellitesDetailsByNoradIds(
  db: ExpoSQLiteDatabase,
  noradIds: string[]
): Promise<SatelliteCatalogueType[]> {
  if (noradIds.length === 0) return [];

  return db
    .select()
    .from(SatelliteCatalogue)
    .where(inArray(SatelliteCatalogue.noradCatId, noradIds));
}

// Method to check which satellites exist in TLE database
export async function checkSatellitesInTleDatabase(
  db: ExpoSQLiteDatabase,
  noradIds: string[]
): Promise<{ found: string[], missing: string[] }> {
  if (noradIds.length === 0) return { found: [], missing: [] };

  // Convert string noradIds to numbers for Satellites table
  const numericNoradIds = noradIds.map(id => parseInt(id)).filter(id => !isNaN(id));

  const foundSatellites = await db
    .select({ noradId: Satellites.noradId })
    .from(Satellites)
    .where(inArray(Satellites.noradId, numericNoradIds));

  const foundIds = foundSatellites.map(sat => sat.noradId.toString());
  const missingIds = noradIds.filter(id => !foundIds.includes(id));

  return { found: foundIds, missing: missingIds };
}