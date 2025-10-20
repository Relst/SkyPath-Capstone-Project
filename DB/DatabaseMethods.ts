import {
  FavouriteSatellitePasses, FavouriteSatellites,
  SatelliteCatalogue,
  SatelliteCatalogueInsert,
  SatelliteCatalogueType, SatelliteInsert,
  Satellites,
  SatelliteType
} from "@/DB/schema";
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {inArray, notInArray, sql} from "drizzle-orm";
import {canDownloadTLE, fetchAllSatellites} from "@/services/ApiQuery";
import {SatellitePass} from "@/types/satellite";
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";
import {addBackFavouriteSatellites} from "@/services/favouriteSatellites";
import {recomputeAllPasses} from "@/hooks/useAppBackgroundUpdater";

export const BLOCK_SIZE = 200;

/**
/ Inserting Methods
*/

export async function upsertSatellites(
  db: ExpoSQLiteDrizzleDB,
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
          name: sql`excluded.name`,
          tle1: sql`excluded.tle1`,
          tle2: sql`excluded.tle2`,
          lastRequested: sql`excluded.lastRequested`,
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
export async function fetchAndStoreAllSatellites(db : ExpoSQLiteDrizzleDB): Promise<number> {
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
  const favourites = db
  .select()
  .from(FavouriteSatellites)
  .all()
  .flatMap(row => row.noradId);

  await db.delete(Satellites);
  console.log("The current number of Satellites is : ", await db.$count(Satellites))
  await upsertSatellites(db, satellites, 1000);
  await cleanupCatalogueSatellites(db)
  if (favourites.length > 0) {
    await addBackFavouriteSatellites(favourites, db);
  }
  await recomputeAllPasses(db);
console.log("All satellites stored successfully");
  return satellites.length;
}




export async function upsertSatelliteCatalogue(
  dbInstance: ExpoSQLiteDrizzleDB,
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
          objectName: sql`excluded.object_name`,
          objectId: sql`excluded.object_id`,
          objectType: sql`excluded.object_type`,
          opsStatusCode: sql`excluded.ops_status_code`,
          owner: sql`excluded.owner`,
          launchDate: sql`excluded.launch_date`,
          launchSite: sql`excluded.launch_site`,
          decayDate: sql`excluded.decay_date`,
          period: sql`excluded.period`,
          inclination: sql`excluded.inclination`,
          apogee: sql`excluded.apogee`,
          perigee: sql`excluded.perigee`,
          rcs: sql`excluded.rcs`,
          dataStatusCode: sql`excluded.data_status_code`,
          orbitCenter: sql`excluded.orbit_center`,
          orbitType: sql`excluded.orbit_type`,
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
    console.log("Checking network conditions for TLE download...");
    const canDownload = await canDownloadTLE("Satellite Catalogue Data");
    if (!canDownload) {
      console.log("Network conditions do not allow TLE download.");
      return [];
    }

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
      noradCatId: sat.NORAD_CAT_ID,  // required, ensure string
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




export async function fetchAndStoreSatelliteCatalogue(db : ExpoSQLiteDrizzleDB) {
  console.log("Starting Satellite Catalogue Update")
  const satelliteData = await fetchSatelliteCatalogue();
  await upsertSatelliteCatalogue(db, satelliteData, 1000);
  console.log("Satellite Catalogue Updated")
}


export async function storePasses(
    db: ExpoSQLiteDrizzleDB,
    noradId: number,
    passes: SatellitePass[]
) {
  if (passes.length === 0) return;

  await db.transaction(async (tx) => {
    for (const pass of passes) {
      await tx
          .insert(FavouriteSatellitePasses)
          .values({
            noradId,
            aos: pass.aos,
            los: pass.los,
            maxElevation: pass.maxElevation,
            aos0 : pass.aos0,
            los0 : pass.los0,
            maxElevationTime: pass.maxElevationTime,
            duration: pass.duration,
          })
          .onConflictDoNothing();
    }
  });

  console.log(`Stored ${passes.length} passes for satellite ${noradId}`);
}


export async function cleanupCatalogueSatellites(db: ExpoSQLiteDrizzleDB) {
  console.log("Cleaning up CatalogueSatellites entries with missing Satellites...");
  const allIds = db.select({noradId : Satellites.noradId})
      .from(Satellites).all()
      .flatMap(r => r.noradId);

  const deleted = db
    .delete(SatelliteCatalogue)
    .where(
        notInArray(SatelliteCatalogue.noradCatId, allIds)
    )
    .run();
  console.log(`Deleted ${deleted.changes} stale CatalogueSatellites entries.`);
}


