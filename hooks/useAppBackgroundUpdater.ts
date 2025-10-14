import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {desc, lt, eq, asc, or, gt} from "drizzle-orm";
import { SatelliteCatalogue, Satellites, FavouriteSatellitePasses, FavouriteSatellites } from "@/DB/schema";
import { fetchAndStoreAllSatellites, fetchAndStoreSatelliteCatalogue, storePasses } from "@/DB/DatabaseMethods";
import { getSettings } from "@/services/settingServices";
import { computePassesInRange } from "@/services/passComputationService";
import {ExpoSQLiteDrizzleDB, useDrizzleDB} from "@/DB/Drizzle-Provider";


// constants
const ONE_HOUR = 60 * 60 * 1000;
const FIFTEEN_MIN = 15 * 60 * 1000;
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const PASS_LOOK_AHEAD_DAYS = 3;
const PASS_CLEANUP_INTERVAL = 3 * 60 * 1000; // 3 min

export function useAppBackgroundUpdater(showModal: (v: boolean) => void, initalized : boolean) {
  const db = useDrizzleDB();
  type intervalType = ReturnType<typeof setInterval>;
  const timers = useRef<{ catalogue?: intervalType; satellites?: intervalType; passes?: intervalType }>({});

  // ──────────────────────────────────────────────
  // Startup logic
  // ──────────────────────────────────────────────
  useEffect(() => {
    if (!initalized) return;
    let isActive = true;

    async function initialize() {
      console.log("Initializing background updater...");

      await checkAndUpdateCatalogue();
      await checkAndUpdateSatellites();
      await refreshFavouritePasses();

      // start intervals
      timers.current.catalogue = setInterval(checkAndUpdateCatalogue, ONE_HOUR);
      timers.current.satellites = setInterval(checkAndUpdateSatellites, FIFTEEN_MIN);
      timers.current.passes = setInterval(refreshFavouritePasses, PASS_CLEANUP_INTERVAL);
    }

    initialize();

    return () => {
      isActive = false;
      Object.values(timers.current).forEach(clearInterval);
    };
  }, [initalized]);

  // ──────────────────────────────────────────────
  // Catalogue
  // ──────────────────────────────────────────────
  async function checkAndUpdateCatalogue() {
    try {
      const lastUpdatedStr = await AsyncStorage.getItem("SatCat_LastUpdated");
      const lastUpdated = lastUpdatedStr ? parseInt(lastUpdatedStr) : 0;
      const now = Date.now();

      const count = await db.$count(SatelliteCatalogue);
      const needsUpdate = count === 0 || now - lastUpdated > SEVEN_DAYS;

      if (!needsUpdate) {
        console.log(
          "Last Catalogue updated:",
          new Date(lastUpdated).toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          })
        );

        console.log("Catalogue up-to-date.");
        return;
      }

      console.log("Updating Satellite Catalogue...");
      showModal(true);
      await fetchAndStoreSatelliteCatalogue(db);
      console.log("Catalogue update complete.");
    } catch (err) {
      console.error("Catalogue update failed:", err);
    } finally {
      showModal(false);
    }
  }

  // ──────────────────────────────────────────────
  // Satellites
  // ──────────────────────────────────────────────
  async function checkAndUpdateSatellites() {
    try {
      const settings = await getSettings();
      const now = Date.now();

      const count = await db.$count(Satellites);
      if (count === 0) {
        console.log("No satellites, fetching...");
        showModal(true);
        await fetchAndStoreAllSatellites(db);
        return;
      }

      const oldest = db
        .select({ lastRequested: Satellites.lastRequested })
        .from(Satellites)
        .orderBy(asc(Satellites.lastRequested))
        .limit(1)
        .get();

      console.log(
          "Oldest satellite last requested at:",
          new Date(parseInt(oldest?.lastRequested)).toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          })
        );

      const threshold = settings.TIME_TO_UPDATE * ONE_HOUR;
      const needsUpdate = !oldest || now - parseInt(oldest.lastRequested) > threshold;

      if (needsUpdate) {
        console.log("Updating all satellites...");
        showModal(true);
        await fetchAndStoreAllSatellites(db);
        console.log("Satellite update complete.");
      } else {
        console.log("Satellites up-to-date.");
      }
    } catch (err) {
      console.error("Satellite update failed:", err);
    } finally {
      showModal(false);
    }
  }

  // ──────────────────────────────────────────────
  // Favourite Passes (cleanup + extend)
  // ──────────────────────────────────────────────
  async function refreshFavouritePasses() {
    try {
      const favourites = await db.select().from(FavouriteSatellites);
      if (favourites.length === 0) return;
      const settings = await getSettings();

      const now = new Date();
      const newLookAhead = Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD);
      const endTime = new Date(now.getTime() + newLookAhead * ONE_HOUR * 24);
      console.log("Remove all satellites whose aos is after ", endTime.toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          }));

      for (const { noradId } of favourites) {
        // Cleanup old passes
        const nowIso = new Date(Date.now() - 30 * 60 * 1000).toISOString();// only remove passes that ended more than 30 min ago
        await db.delete(FavouriteSatellitePasses).where(
            or(
                lt(FavouriteSatellitePasses.los, nowIso),
                gt(FavouriteSatellitePasses.aos, endTime.toISOString())
            )
        );
        // Get current passes
        const passes = await db
          .select()
          .from(FavouriteSatellitePasses)
          .where(eq(FavouriteSatellitePasses.noradId, noradId))
          .orderBy(FavouriteSatellitePasses.aos);


        if (passes.length === 0) {
          const newPasses = await computePassesInRange(db, noradId, now, endTime);
          await storePasses(db, noradId, newPasses);
          continue;
        }

        const lastPass = new Date(passes[passes.length - 1].los);
        if (lastPass < endTime) {
          const newPasses = await computePassesInRange(db, noradId, lastPass, endTime);
          await storePasses(db, noradId, newPasses);
        }
      }

      console.log("Favourite passes refreshed.");
    } catch (err) {
      console.error("Failed to refresh passes:", err);
    }
  }

  // ──────────────────────────────────────────────
  // Manual full recompute (for location change)
  // ──────────────────────────────────────────────
  async function recomputeAllPasses() {
    console.log("Recomputing all passes ");
    const favourites = await db.select().from(FavouriteSatellites);
    await db.delete(FavouriteSatellitePasses);
    console.log("Left with ", await db.$count(FavouriteSatellitePasses))
    const settings = await getSettings();
    console.log("RECOMPUTE SETTINGS", settings)
    const now = new Date();
    const endTime = new Date(now.getTime() + Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD) * 24 * ONE_HOUR);
    console.log("END TIME", endTime.toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          }))

    for (const { noradId } of favourites) {
      const newPasses = await computePassesInRange(db, noradId, now, endTime);
      await storePasses(db, noradId, newPasses);
    }

    console.log("All passes recomputed.");
  }

  return { recomputeAllPasses, checkAndUpdateCatalogue, checkAndUpdateSatellites};
}

export async function recomputeAllPasses(db : ExpoSQLiteDrizzleDB) {
    console.log("Recomputing all passes ");
    const favourites = await db.select().from(FavouriteSatellites);
    await db.delete(FavouriteSatellitePasses);
    console.log("Left with ", await db.$count(FavouriteSatellitePasses))
    const settings = await getSettings();
    console.log("RECOMPUTE SETTINGS", settings)
    const now = new Date();
    const endTime = new Date(now.getTime() + Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD) * 24 * ONE_HOUR);
    console.log("END TIME", endTime.toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          }))

    for (const { noradId } of favourites) {
      const newPasses = await computePassesInRange(db, noradId, now, endTime);
      await storePasses(db, noradId, newPasses);
    }

    console.log("All passes recomputed.");
}


export async function checkAndUpdateCatalogue(db : ExpoSQLiteDrizzleDB, showModal: (v: boolean) => void) {
    try {
      const lastUpdatedStr = await AsyncStorage.getItem("SatCat_LastUpdated");
      const lastUpdated = lastUpdatedStr ? parseInt(lastUpdatedStr) : 0;
      const now = Date.now();

      const count = await db.$count(SatelliteCatalogue);
      const needsUpdate = count === 0 || now - lastUpdated > SEVEN_DAYS;

      if (!needsUpdate) {
        console.log(
          "Last Catalogue updated:",
          new Date(lastUpdated).toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          })
        );

        console.log("Catalogue up-to-date.");
        return;
      }

      console.log("Updating Satellite Catalogue...");
      showModal(true);
      await fetchAndStoreSatelliteCatalogue(db);
      console.log("Catalogue update complete.");
    } catch (err) {
      console.error("Catalogue update failed:", err);
    } finally {
      showModal(false);
    }
  }

  // ──────────────────────────────────────────────
  // Satellites
  // ──────────────────────────────────────────────
export async function checkAndUpdateSatellites(db : ExpoSQLiteDrizzleDB, showModal: (v: boolean) => void) {
    try {
      const settings = await getSettings();
      const now = Date.now();

      const count = await db.$count(Satellites);
      if (count === 0) {
        console.log("No satellites, fetching...");
        showModal(true);
        await fetchAndStoreAllSatellites(db);
        return;
      }

      const oldest = db
        .select({ lastRequested: Satellites.lastRequested })
        .from(Satellites)
        .orderBy(asc(Satellites.lastRequested))
        .limit(1)
        .get();

      const threshold = settings.TIME_TO_UPDATE * ONE_HOUR;
      const needsUpdate = !oldest || now - parseInt(oldest.lastRequested) > threshold;

      if (needsUpdate) {
        console.log("Updating all satellites...");
        showModal(true);
        await fetchAndStoreAllSatellites(db);
        console.log("Satellite update complete.");
      } else {
        console.log("Satellites up-to-date.");
        console.log(
          "Oldest satellite last requested at:",
          new Date(parseInt(oldest?.lastRequested)).toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          })
        );
      }
    } catch (err) {
      console.error("Satellite update failed:", err);
    } finally {
      showModal(false);
  }
}


export async function refreshFavouritePasses(db : ExpoSQLiteDrizzleDB) {
    try {
      const favourites = await db.select().from(FavouriteSatellites);
      if (favourites.length === 0) return;
      const settings = await getSettings();

      const now = new Date();
      const newLookAhead = Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD);
      const endTime = new Date(now.getTime() + newLookAhead * ONE_HOUR * 24);
      console.log("Remove all satellites whose aos is after ", endTime.toLocaleString("en-GB", {
            weekday: "short",   // e.g. Wed
            day: "2-digit",     // 15
            month: "short",     // Oct
            year: "numeric",    // 2025
            hour: "2-digit",    // 04
            minute: "2-digit",  // 23
            second: "2-digit",  // 10
            hour12: false,      // use 24-hour format
          }));

      for (const { noradId } of favourites) {
        // Cleanup old passes
        const nowIso = new Date(Date.now() - 30 * 60 * 1000).toISOString();// only remove passes that ended more than 30 min ago
        await db.delete(FavouriteSatellitePasses).where(
            or(
                lt(FavouriteSatellitePasses.los, nowIso),
                gt(FavouriteSatellitePasses.aos, endTime.toISOString())
            )
        );
        // Get current passes
        const passes = await db
          .select()
          .from(FavouriteSatellitePasses)
          .where(eq(FavouriteSatellitePasses.noradId, noradId))
          .orderBy(FavouriteSatellitePasses.aos);


        if (passes.length === 0) {
          const newPasses = await computePassesInRange(db, noradId, now, endTime);
          await storePasses(db, noradId, newPasses);
          continue;
        }

        const lastPass = new Date(passes[passes.length - 1].los);
        if (lastPass < endTime) {
          const newPasses = await computePassesInRange(db, noradId, lastPass, endTime);
          await storePasses(db, noradId, newPasses);
        }
      }

      console.log("Favourite passes refreshed.");
    } catch (err) {
      console.error("Failed to refresh passes:", err);
    }
}