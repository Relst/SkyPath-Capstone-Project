//Pass Service
import { querySatelliteById } from "@/services/dbService";
import {getLocationFromSettings, getStepSizeFromSettings} from "@/services/utils";
import { AzmElevPoint, SatellitePass } from '@/types/satellite';
import * as satellite from 'satellite.js';

import { getSettings } from "@/services/settingServices";
import {Satellites} from "@/DB/schema";
import {eq} from "drizzle-orm";
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";

function getObserverGd(latitude: number, longitude: number, heightKm = 0) {
  return {
    latitude: satellite.degreesToRadians(latitude),
    longitude: satellite.degreesToRadians(longitude),
    height: heightKm,
  };
}

/**
 * Refines the time for X degree crossing between a start and end time
 */
function refineXDegCrossing(
  satrec: satellite.SatRec,
  observerGd: any,
  tStart: Date,
  tEnd: Date,
  crossingDeg: number
): Date {
  let t1 = tStart.getTime();
  let t2 = tEnd.getTime();

  for (let i = 0; i < 20; i++) {
    const tMid = (t1 + t2) / 2;
    const midDate = new Date(tMid);
    const posMid = satellite.propagate(satrec, midDate)?.position;
    if (!posMid) {
      break;
    }

    const elevMid = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(
          posMid,
          satellite.gstime(midDate)
      )).elevation
    );

    const elevStart = getElevationAtTime(satrec, observerGd, tStart);

    if ((elevStart - crossingDeg) * (elevMid - crossingDeg) <= 0) {
      t2 = tMid;
    } else {
      t1 = tMid;
    }
  }

  return new Date((t1 + t2) / 2);
}

function getElevationAtTime(
  satrec: satellite.SatRec,
  observerGd: any,
  time: Date
): number {
  const pos = satellite.propagate(satrec, time)?.position;
  if (!pos) return -Infinity;
  return satellite.radiansToDegrees(
    satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(pos, satellite.gstime(time))).elevation
  );
}

/**
 * Finds and refines the time for max elevation between aos and los
 */
function refineMaxElevation(
  satrec: satellite.SatRec,
  observerGd: any,
  aos: Date,
  los: Date
): { maxElevation: number; maxTime: Date } {
  let maxElev = -Infinity;
  let maxTime = aos.getTime();

  let tLow = aos.getTime();
  let tHigh = los.getTime();

  for (let i = 0; i < 20; i++) {
    const t1 = tLow + (tHigh - tLow) / 3;
    const t2 = tHigh - (tHigh - tLow) / 3;

    const elev1 = getElevationAtTime(satrec, observerGd, new Date(t1));
    const elev2 = getElevationAtTime(satrec, observerGd, new Date(t2));

    if (elev1 > elev2) {
      tHigh = t2;
      if (elev1 > maxElev) {
        maxElev = elev1;
        maxTime = t1;
      }
    } else {
      tLow = t1;
      if (elev2 > maxElev) {
        maxElev = elev2;
        maxTime = t2;
      }
    }
  }

  return { maxElevation: maxElev, maxTime: new Date(maxTime) };
}

/**
 * CORE PASS DETECTION ENGINE
 * Detects satellite passes in a given time range
 * Returns array of passes and the next search time
 */
async function detectPassesInRange(
  satrec: satellite.SatRec,
  observerGd: any,
  startTime: Date,
  endTime: Date,
  minElevation: number,
  stepSizeSeconds: number,
  signal?: { cancelled: boolean },
  maxPasses?: number, // Optional: stop after finding N passes
  onProgress? : (pass : SatellitePass[]) =>void
): Promise<{ passes: SatellitePass[]; nextSearchTime: Date }> {
  const passes: SatellitePass[] = [];
  let t = new Date(startTime);
  let prevElev = getElevationAtTime(satrec, observerGd, t);

  while (t < endTime) {
    if (signal?.cancelled) {
      console.log("Pass detection cancelled");
      break;
    }

    // Check if we've found enough passes
    if (maxPasses !== undefined && passes.length >= maxPasses) {
      break;
    }

    const tNext = new Date(t.getTime() + stepSizeSeconds * 1000);
    const elev1 = prevElev;
    const elev2 = getElevationAtTime(satrec, observerGd, tNext);
    prevElev = elev2;

    if (!isFinite(elev1) || !isFinite(elev2)) {
      t = tNext;
      continue;
    }

    // Detect 0° RISING crossing (satellite coming above horizon)
    if (elev1 < 0 && elev2 >= 0) {
      // Refine AOS0 with one step before and after for accuracy
      const tBefore = new Date(t.getTime() - stepSizeSeconds * 1000);
      const tAfter = new Date(tNext.getTime() + stepSizeSeconds * 1000);
      const aos0 = refineXDegCrossing(satrec, observerGd, tBefore, tAfter, 0);

      // Search forward to find LOS0, tracking AOS/LOS at min elevation as we go
      let searchTime = new Date(aos0.getTime() + stepSizeSeconds * 1000);
      let searchPrevElev = getElevationAtTime(satrec, observerGd, searchTime);
      let maxElevInPass = searchPrevElev;
      let los0: Date | null = null;
      let aosMinElev: Date | null = null;
      let losMinElev: Date | null = null;

      while (searchTime < endTime) {
        if (signal?.cancelled) break;

        const searchNext = new Date(searchTime.getTime() + stepSizeSeconds * 1000);
        const searchElev1 = searchPrevElev;
        const searchElev2 = getElevationAtTime(satrec, observerGd, searchNext);
        searchPrevElev = searchElev2;

        if (!isFinite(searchElev1) || !isFinite(searchElev2)) {
          searchTime = searchNext;
          continue;
        }

        // Track max elevation during the pass
        if (searchElev1 > maxElevInPass) {
          maxElevInPass = searchElev1;
        }

        // Find AOS at min elevation (rising crossing)
        if (!aosMinElev && searchElev1 < minElevation && searchElev2 >= minElevation) {
          aosMinElev = refineXDegCrossing(satrec, observerGd, searchTime, searchNext, minElevation);
        }

        // Find LOS at min elevation (falling crossing)
        if (aosMinElev && !losMinElev && searchElev1 > minElevation && searchElev2 <= minElevation) {
          losMinElev = refineXDegCrossing(satrec, observerGd, searchTime, searchNext, minElevation);
        }

        // Found 0° FALLING crossing (satellite going below horizon)
        if (searchElev1 > 0 && searchElev2 <= 0) {
          const tBeforeLOS = new Date(searchTime.getTime() - stepSizeSeconds * 1000);
          const tAfterLOS = new Date(searchNext.getTime() + stepSizeSeconds * 1000);
          los0 = refineXDegCrossing(satrec, observerGd, tBeforeLOS, tAfterLOS, 0);
          break;
        }

        searchTime = searchNext;
      }

      // Check if we found a complete pass that meets minimum elevation
      if (los0 && maxElevInPass >= minElevation && aosMinElev && losMinElev) {
        const { maxElevation, maxTime } = refineMaxElevation(satrec, observerGd, aosMinElev, losMinElev);

        passes.push({
          aos: aosMinElev.toISOString(),
          los: losMinElev.toISOString(),
          aos0: aos0.toISOString(),
          los0: los0.toISOString(),
          maxElevation: maxElevation,
          maxElevationTime: maxTime.toISOString(),
          duration: (losMinElev.getTime() - aosMinElev.getTime()) / 1000,
        });
        if (onProgress) onProgress(passes);
        await new Promise(resolve => setTimeout(resolve, 10));

        // Jump to end of pass and continue
        t = new Date(los0.getTime() + stepSizeSeconds * 1000);
        prevElev = getElevationAtTime(satrec, observerGd, t);
        continue;
      }

      // If pass didn't meet criteria, jump past LOS0
      if (los0) {
        t = new Date(los0.getTime() + stepSizeSeconds * 1000);
        prevElev = getElevationAtTime(satrec, observerGd, t);
        continue;
      }
    }

    t = tNext;
  }

  return { passes, nextSearchTime: t };
}

/**
 * Main pass computation function
 * Computes all passes within the specified time range
 */
export async function computeSatellitePasses(
  tle1: string,
  tle2: string,
  minElevation: number,
  daysLookAhead: number,
  observerLat = -37.0308,
  observerLon = 174.9613422,
  observerHeightKm = 0,
  onProgress?: (pass: SatellitePass[]) => void,
  signal?: { cancelled: boolean }
): Promise<SatellitePass[]> {
  const satrec = satellite.twoline2satrec(tle1, tle2);
  const observerGd = getObserverGd(observerLat, observerLon, observerHeightKm);

  const now = new Date();
  const startTime = new Date(now.getTime()); // Start 30 mins before now
  const endTime = new Date(now.getTime() + daysLookAhead * 24 * 60 * 60 * 1000);

  const stepS = await getStepSizeFromSettings();

  console.log(`Computing passes - Step: ${stepS}s, Days: ${daysLookAhead}`);
  // Check if currently in a pass
  const currentElevation = getElevationAtTime(satrec, observerGd, now);
  let searchStartTime = new Date(now);

  // If currently above horizon, backtrack to find AOS0
  if (currentElevation > 0) {
    console.log(`Currently in pass (${currentElevation.toFixed(2)}°), backtracking...`);

    let backtrack = new Date(now.getTime() - stepS * 1000);
    let prevBackElev = getElevationAtTime(satrec, observerGd, backtrack);

    // Backtrack max 6 hours to find when we crossed the horizon
    const maxBacktrack = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    while (backtrack > maxBacktrack && prevBackElev > 0) {
      backtrack = new Date(backtrack.getTime() - stepS * 1000);
      prevBackElev = getElevationAtTime(satrec, observerGd, backtrack);
    }

    searchStartTime = backtrack;
  }


  const { passes } = await detectPassesInRange(
    satrec,
    observerGd,
    searchStartTime,
    endTime,
    minElevation,
    stepS,
    signal,
    undefined,
    onProgress,
  );

  if (onProgress) {
    onProgress(passes);
  }

  return passes;
}

/**
 * Compute satellite passes within a specific time range
 */
export async function computePassesInRange(
  db: ExpoSQLiteDrizzleDB,
  noradId: number,
  startTime: Date,
  endTime: Date,
  onProgress?: (passes: SatellitePass[]) => void,
  signal?: { cancelled: boolean }
): Promise<SatellitePass[]> {
  const sat = db
    .select()
    .from(Satellites)
    .where(eq(Satellites.noradId, noradId))
    .get();

  if (!sat) {
    console.warn(`Satellite ${noradId} not found`);
    return [];
  }

  const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
  const location = await getLocationFromSettings(db);
  const settings = await getSettings();
  const minElevation = settings.MIN_ELEVATION;
  const stepSizeSeconds = await getStepSizeFromSettings();

  const observerGd = getObserverGd(
    location.LATITUDE,
    location.LONGITUDE,
    location.ALTITUDE / 1000
  );

  const { passes } = await detectPassesInRange(
    satrec,
    observerGd,
    startTime,
    endTime,
    minElevation,
    stepSizeSeconds,
    signal
  );

  if (onProgress) {
    onProgress(passes);
  }

  return passes;
}

/**
 * Compute only the next upcoming pass
 * If currently in a pass, returns the current pass
 * Otherwise returns the next future pass
 */
export async function computeNextPass(
  db: ExpoSQLiteDrizzleDB,
  noradId: number
): Promise<{pass: SatellitePass, tle1: string, tle2: string} | null> {
  const sat = db
    .select()
    .from(Satellites)
    .where(eq(Satellites.noradId, noradId))
    .get();

  if (!sat) {
    console.warn(`Satellite ${noradId} not found`);
    return null;
  }

  const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
  const location = await getLocationFromSettings(db);
  const settings = await getSettings();
  const minElevation = settings.MIN_ELEVATION;
  const stepSizeSeconds = await getStepSizeFromSettings();
  const daysLookAhead = settings.DAYS_TO_LOOK_AHEAD;

  const observerGd = getObserverGd(
    location.LATITUDE,
    location.LONGITUDE,
    location.ALTITUDE / 1000
  );

  const now = new Date();
  const endTime = new Date(now.getTime() + daysLookAhead * 24 * 60 * 60 * 1000);

  // Check if currently in a pass
  const currentElevation = getElevationAtTime(satrec, observerGd, now);
  let searchStartTime = new Date(now);

  // If currently above horizon, backtrack to find AOS0
  if (currentElevation > 0) {
    console.log(`Currently in pass (${currentElevation.toFixed(2)}°), backtracking...`);

    let backtrack = new Date(now.getTime() - stepSizeSeconds * 1000);
    let prevBackElev = getElevationAtTime(satrec, observerGd, backtrack);

    // Backtrack max 6 hours to find when we crossed the horizon
    const maxBacktrack = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    while (backtrack > maxBacktrack && prevBackElev > 0) {
      backtrack = new Date(backtrack.getTime() - stepSizeSeconds * 1000);
      prevBackElev = getElevationAtTime(satrec, observerGd, backtrack);
    }

    searchStartTime = backtrack;
  }

  // Use the core detection engine to find just the first pass
  const { passes } = await detectPassesInRange(
    satrec,
    observerGd,
    searchStartTime,
    endTime,
    minElevation,
    stepSizeSeconds,
    undefined,
    1 // Only find 1 pass
  );

  if (passes.length > 0) {
    console.log(`Next pass found - AOS: ${passes[0].aos}, Max: ${passes[0].maxElevation.toFixed(2)}°`);
    return {
      pass: passes[0],
      tle1: sat.tle1,
      tle2: sat.tle2
    };
  }

  console.log('No passes found in the search window');
  return null;
}

export async function computeSatellitePassesForSatellite(
  db: ExpoSQLiteDrizzleDB,
  noradId: number,
  daysLookAhead: number,
  onProgress?: (passCount: SatellitePass[]) => void,
  signal?: { cancelled: boolean }
) {
  let satellite = db.select()
    .from(Satellites)
    .where(eq(Satellites.noradId, noradId)).get();

  if (!satellite) {
    return [];
  }

  const location = await getLocationFromSettings(db);
  const settings = await getSettings();
  const minElevation = settings.MIN_ELEVATION;

  let lat = location.LATITUDE;
  let long = location.LONGITUDE;
  let alt = location.ALTITUDE / 1000;

  console.log("Location:", location);
  return computeSatellitePasses(
    satellite.tle1,
    satellite.tle2,
    minElevation,
    daysLookAhead,
    lat,
    long,
    alt,
    onProgress,
    signal
  );
}

export async function getPathAzmElev(
  db: ExpoSQLiteDrizzleDB,
  start: Date,
  end: Date,
  tle1: string,
  tle2: string,
  resolution: number
): Promise<AzmElevPoint[]> {
  const pointsCount = Math.max(resolution, 3);
  let location = await getLocationFromSettings(db);

  const observerLat = location.LATITUDE;
  const observerLon = location.LONGITUDE;
  const observerHeightKm = location.ALTITUDE / 1000;

  const satrec = satellite.twoline2satrec(tle1, tle2);

  const observerGd = {
    latitude: satellite.degreesToRadians(observerLat),
    longitude: satellite.degreesToRadians(observerLon),
    height: observerHeightKm,
  };

  const startMs = start.getTime();
  const endMs = end.getTime();
  const stepMs = (endMs - startMs) / (pointsCount - 1);

  const points: AzmElevPoint[] = [];

  for (let i = 0; i < pointsCount; i++) {
    const t = new Date(startMs + i * stepMs);
    const posVel = satellite.propagate(satrec, t);

    if (!posVel?.position) {
      continue;
    }

    const gmst = satellite.gstime(t);
    const ecf = satellite.eciToEcf(posVel.position, gmst);
    const look = satellite.ecfToLookAngles(observerGd, ecf);

    const azDeg = satellite.radiansToDegrees(look.azimuth);
    const elDeg = satellite.radiansToDegrees(look.elevation);

    points.push({
      azimuth: azDeg,
      elevation: elDeg,
    });
  }

  return points;
}