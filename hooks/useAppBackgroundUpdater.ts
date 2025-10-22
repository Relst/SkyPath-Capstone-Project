import { fetchAndStoreAllSatellites, fetchAndStoreSatelliteCatalogue, storePasses } from "@/DB/DatabaseMethods";
import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { FavouriteSatellitePasses, FavouriteSatellites, SatelliteCatalogue, Satellites } from "@/DB/schema";
import { computePassesInRange } from "@/services/satellitePassService";
import { getSettings } from "@/services/settingServices";
import { useBackgroundStore } from "@/stores/backgroundStores";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { asc, eq, gt, lt, or } from "drizzle-orm";
import { useEffect, useRef } from "react";
import {addBackFavouriteSatellites} from "@/services/favouriteSatellites";
import {baseNoradIds} from "@/app/(tabs)/settings";
import {DEFAULT_USER_SETTINGS} from "@/types/Settings";

let refreshPassesAbortController: AbortController | null = null;
let recomputePassesAbortController: AbortController | null = null;

// constants
const ONE_HOUR = 60 * 60 * 1000;
const FIFTEEN_MIN = 15 * 60 * 1000;
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const PASS_LOOK_AHEAD_DAYS = 2;
const PASS_CLEANUP_INTERVAL = 3 * 60 * 1000; // 3 min

export async function recomputeAllPasses(db: ExpoSQLiteDrizzleDB) {
    // Cancel any existing recompute
    if (recomputePassesAbortController) {
        recomputePassesAbortController.abort();
        //console.log("Cancelling previous recomputeAllPasses...");
    }

    recomputePassesAbortController = new AbortController();
    const signal = recomputePassesAbortController.signal;

    const { setRefreshingPasses } = useBackgroundStore.getState();

    try {
        setRefreshingPasses(true);

        if (signal.aborted) return;

        //console.log("Recomputing all passes ");
        const favourites = await db.select().from(FavouriteSatellites);

        if (signal.aborted) return;

        await db.delete(FavouriteSatellitePasses);
        //console.log("Left with ", await db.$count(FavouriteSatellitePasses));

        if (signal.aborted) return;

        const settings = await getSettings();
        //console.log("RECOMPUTE SETTINGS", settings);

        const now = new Date();
        const endTime = new Date(now.getTime() + Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD) * 24 * ONE_HOUR);

        /*console.log("END TIME", endTime.toLocaleString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }));*/

        for (const {noradId} of favourites) {
            if (signal.aborted) {
                //console.log("Recompute aborted, stopping...");
                return;
            }

            try {
                const newPasses = await computePassesInRange(db, noradId, now, endTime);
                if (signal.aborted) return;
                await storePasses(db, noradId, newPasses);
            } catch (err: any) {
                if (err?.message?.includes('FOREIGN KEY constraint failed')) {
                    //console.log(`Satellite ${noradId} was removed, skipping...`);
                    continue;
                }
                throw err;
            }
        }

        //console.log("All passes recomputed.");
    } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
            //console.log("Recompute was aborted");
        } else {
            console.error("Recompute failed:", err);
        }
    } finally {
        if (recomputePassesAbortController?.signal === signal) {
            setRefreshingPasses(false);
            recomputePassesAbortController = null;
        }
    }
}


export async function checkAndUpdateCatalogue(db: ExpoSQLiteDrizzleDB,
                                              showModal: (v: boolean) => void,
                                              setName?: (v: string) => void,
                                              interactableName: string = "Updating") {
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
            return false;
        }

        console.log("Updating Satellite Catalogue...");
        showModal(true);
        if (setName) setName(`${interactableName} Satellite Catalogue`);
        await fetchAndStoreSatelliteCatalogue(db);
        if (setName) setName(`${interactableName} Satellite TLE Data`);
        await fetchAndStoreAllSatellites(db);
        console.log("Catalogue update complete.");

        return true;
    } catch (err) {
        console.error("Catalogue update failed:", err);
        return false;
    } finally {
        showModal(false);
    }
}

// ──────────────────────────────────────────────
// Satellites
// ──────────────────────────────────────────────
export async function checkAndUpdateSatellites(db: ExpoSQLiteDrizzleDB,
                                               showModal: (v: boolean) => void,
                                               setName?: (v: string) => void,) {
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
            .select({lastRequested: Satellites.lastRequested})
            .from(Satellites)
            .orderBy(asc(Satellites.lastRequested))
            .limit(1)
            .get();

        const threshold = settings.TIME_TO_UPDATE * ONE_HOUR;
        const needsUpdate = !oldest || now - parseInt(oldest.lastRequested) > threshold;

        if (needsUpdate) {
            console.log("Updating all satellites...");
            showModal(true);
            if (setName) setName("Updating Satellite Catalogue");
            await fetchAndStoreSatelliteCatalogue(db);
            if (setName) setName("Updating Satellite TLE Data");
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


export async function refreshFavouritePasses(db: ExpoSQLiteDrizzleDB) {
    // Cancel any existing refresh
    if (refreshPassesAbortController) {
        refreshPassesAbortController.abort();
        //console.log("Cancelling previous refreshFavouritePasses...");
    }

    // Create new controller for this run
    refreshPassesAbortController = new AbortController();
    const signal = refreshPassesAbortController.signal;

    const { setRefreshingPasses } = useBackgroundStore.getState();

    try {
        setRefreshingPasses(true);

        // Check if aborted before each major operation
        if (signal.aborted) return;

        const favourites = await db.select().from(FavouriteSatellites);
        if (favourites.length === 0) return;

        if (signal.aborted) return;

        const settings = await getSettings();
        const now = new Date();
        const newLookAhead = Math.min(PASS_LOOK_AHEAD_DAYS, settings.DAYS_TO_LOOK_AHEAD);
        const toIso = new Date(Date.now() - 30 * 60 * 1000);
        const endTime = new Date(now.getTime() + newLookAhead * ONE_HOUR * 24);
        const sixHoursBeforeLookAheadDays = new Date(endTime.getTime() - 6 * ONE_HOUR);


       /*console.log("Remove all satellites whose aos is before ", toIso.toLocaleString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }));*/

        const nowIso = toIso.toISOString();

        for (const {noradId} of favourites) {
            // Check abort before processing each satellite
            if (signal.aborted) {
                //console.log("Refresh aborted, stopping...");
                return;
            }

            try {
                await db.delete(FavouriteSatellitePasses).where(
                    or(
                        lt(FavouriteSatellitePasses.los, nowIso),
                        gt(FavouriteSatellitePasses.aos, endTime.toISOString())
                    )
                );

                if (signal.aborted) return;

                const passes = await db
                    .select()
                    .from(FavouriteSatellitePasses)
                    .where(eq(FavouriteSatellitePasses.noradId, noradId))
                    .orderBy(FavouriteSatellitePasses.los);

                if (signal.aborted) return;

                if (passes.length === 0) {
                    const newPasses = await computePassesInRange(db, noradId, now, endTime);
                    if (signal.aborted) return;
                    await storePasses(db, noradId, newPasses);
                    continue;
                }

                const lastPass = new Date(passes[passes.length - 1].los);
                if (lastPass < sixHoursBeforeLookAheadDays) {
                    const newPasses = await computePassesInRange(db, noradId, lastPass, endTime);
                    if (signal.aborted) return;
                    await storePasses(db, noradId, newPasses);
                }
            } catch (err: any) {
                if (err?.message?.includes('FOREIGN KEY constraint failed')) {
                    //console.log(`Satellite ${noradId} was removed, skipping...`);
                    continue;
                }
                //console.log(err);
            }
        }

        console.log("Favourite passes refreshed.");
    } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
            console.log("Refresh was aborted");
        } else {
            console.error("Failed to refresh passes:", err);
        }
    } finally {
        // Only clear flag if this is still the active controller
        if (refreshPassesAbortController?.signal === signal) {
            setRefreshingPasses(false);
            refreshPassesAbortController = null;
        }
    }
}

export function useAppBackgroundUpdater(showModal: (v: boolean) => void, initalized: boolean, setName: (v: string) => void) {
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
      //console.log("Initializing background updater...");

      const result = await checkAndUpdateCatalogue(db, showModal, setName);
      if (!result) await checkAndUpdateSatellites(db, showModal, setName);
      const firstLaunch = await AsyncStorage.getItem("FirstEverLaunch");
      if (firstLaunch == null) {
          const { setRefreshingSatellites } = useBackgroundStore.getState();
          setRefreshingSatellites(true);
          await addBackFavouriteSatellites(baseNoradIds, db);
          await AsyncStorage.setItem("FirstEverLaunch", "false");
          await AsyncStorage.setItem("userSettings", JSON.stringify(DEFAULT_USER_SETTINGS));
          setRefreshingSatellites(false);
          console.log("Added Default items")
      }
      const settings = await getSettings();
      setName("Refreshing Passes")
      showModal(true);
      if (settings.LOCATION_MODE == 'CustomLocation'){
        await refreshFavouritePasses(db);
      }else{
          await recomputeAllPasses(db);
      }
      showModal(false);
      const settings = await getSettings();
      if (settings.LOCATION_MODE == 'LiveTrackingCustomAltitude' || settings.LOCATION_MODE == 'LiveTracking') {
          console.log('Activating Location Watching');
          await useBackgroundStore.getState().startWatchingLocation();
      }else{
          console.log('Deactivating Location Watching');
          await useBackgroundStore.getState().stopWatchingLocation();
      }


      timers.current.satellites = setInterval(() => checkAndUpdateSatellites(db, showModal, setName), FIFTEEN_MIN);
      timers.current.passes = setInterval(() => refreshFavouritePasses(db), PASS_CLEANUP_INTERVAL);

    }

    initialize();

    return () => {
      isActive = false;
      Object.values(timers.current).forEach(clearInterval);
    };
  }, [initalized]);
  return {
    recomputeAllPasses: () => recomputeAllPasses(db),
    checkAndUpdateCatalogue: () => checkAndUpdateCatalogue(db, showModal),
    checkAndUpdateSatellites: () => checkAndUpdateSatellites(db, showModal),
  };
}
