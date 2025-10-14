// services/passComputationService.ts
/**
 * Pass Computation Service
 * Handles all satellite pass calculations and algorithms
 */

import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';
import { Satellites } from '@/DB/schema';
import { SatellitePass } from '@/types/satellite';
import * as satellite from 'satellite.js';
import { getSettings} from '@/services/settingServices';
import { getLocationFromSettings, getStepSizeFromSettings } from '@/services/utils';
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get observer position for satellite calculations
 */
function getObserverGd(latitude: number, longitude: number, heightKm = 0) {
  return {
    latitude: satellite.degreesToRadians(latitude),
    longitude: satellite.degreesToRadians(longitude),
    height: heightKm,
  };
}

/**
 * Get elevation at a specific time
 */
function getElevationAtTime(
  satrec: satellite.SatRec,
  observerGd: any,
  time: Date
): number {
  const pos = satellite.propagate(satrec, time)?.position;
  if (!pos) return -Infinity;
  return satellite.radiansToDegrees(
    satellite.ecfToLookAngles(
      observerGd,
      satellite.eciToEcf(pos, satellite.gstime(time))
    ).elevation
  );
}

/**
 * Refine time for X degree crossing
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

  const elevStart = getElevationAtTime(satrec, observerGd, tStart);

  for (let i = 0; i < 20; i++) {
    const tMid = (t1 + t2) / 2;
    const midDate = new Date(tMid);
    const elevMid = getElevationAtTime(satrec, observerGd, midDate);

    if ((elevStart - crossingDeg) * (elevMid - crossingDeg) <= 0) {
      t2 = tMid;
    } else {
      t1 = tMid;
    }
  }

  return new Date((t1 + t2) / 2);
}

/**
 * Find and refine max elevation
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

// ============================================================================
// Core Pass Computation Functions
// ============================================================================

/**
 * Compute satellite passes within a time range
 */
export async function computePassesInRange(
  db: ExpoSQLiteDrizzleDB,
  noradId: number,
  startTime: Date,
  endTime: Date,
  onProgress?: (passes: SatellitePass[]) => void,
  signal?: { cancelled: boolean }
): Promise<SatellitePass[]> {
  // Get satellite TLE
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
    location.ALTITUDE / 1000 // Convert to km
  );

  const passes: SatellitePass[] = [];
  let t = new Date(startTime);
  let prevElev = getElevationAtTime(satrec, observerGd, t);

  while (t < endTime) {
    if (signal?.cancelled) {
      console.log('Pass computation cancelled');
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

    // Detect rising pass (crossing minElevation threshold)
    if ((elev1 - minElevation) * (elev2 - minElevation) < 0 && elev1 < elev2) {
      const aosMinElev = refineXDegCrossing(satrec, observerGd, t, tNext, minElevation);

      // Find AOS0 (0-degree crossing)
      const searchStart = new Date(t.getTime() - 300000);
      const aos0Time = refineXDegCrossing(satrec, observerGd, searchStart, aosMinElev, 0);

      // Find LOS
      let searchTime = new Date(aosMinElev.getTime() + stepSizeSeconds * 1000);
      let losMinElev: Date | null = null;
      let prevElevSearch = getElevationAtTime(satrec, observerGd, searchTime);

      while (searchTime < endTime) {
        if (signal?.cancelled) break;

        const tSearchNext = new Date(searchTime.getTime() + stepSizeSeconds * 1000);
        const elevSearch1 = prevElevSearch;
        const elevSearch2 = getElevationAtTime(satrec, observerGd, tSearchNext);
        prevElevSearch = elevSearch2;

        if (!isFinite(elevSearch1) || !isFinite(elevSearch2)) {
          searchTime = tSearchNext;
          continue;
        }

        // Found falling crossing
        if ((elevSearch1 - minElevation) * (elevSearch2 - minElevation) < 0 && elevSearch1 > elevSearch2) {
          losMinElev = refineXDegCrossing(satrec, observerGd, searchTime, tSearchNext, minElevation);
          break;
        }

        searchTime = tSearchNext;
      }

      if (losMinElev) {
        // Find LOS0 (0-degree crossing)
        const searchEnd = new Date(losMinElev.getTime() + 300000);
        const los0Time = refineXDegCrossing(satrec, observerGd, losMinElev, searchEnd, 0);

        // Calculate max elevation
        const { maxElevation, maxTime } = refineMaxElevation(satrec, observerGd, aosMinElev, losMinElev);

        passes.push({
          aos: aosMinElev.toISOString(),
          los: losMinElev.toISOString(),
          aos0: aos0Time.toISOString(),
          los0: los0Time.toISOString(),
          maxElevation,
          maxElevationTime: maxTime.toISOString(),
          duration: (losMinElev.getTime() - aosMinElev.getTime()) / 1000,
        });

        // Report progress
        if (onProgress && passes.length % 5 === 0) {
          onProgress([...passes]);
        }

        // Jump to end of pass
        t = new Date(losMinElev.getTime() + stepSizeSeconds * 1000);
        prevElev = getElevationAtTime(satrec, observerGd, t);
        continue;
      }
    }

    t = tNext;
  }

  return passes;
}

/**
 * Compute only the next upcoming pass
 */
export async function computeNextPass(
  db: ExpoSQLiteDrizzleDB,
  noradId: number,
  startTime: Date = new Date(),
  maxLookAheadDays: number = 7
): Promise<SatellitePass | null> {
  const endTime = new Date(startTime.getTime() + maxLookAheadDays * 24 * 60 * 60 * 1000);
  const passes = await computePassesInRange(db, noradId, startTime, endTime);
  return passes.length > 0 ? passes[0] : null;
}

// ============================================================================
// Azimuth/Elevation Path Computation
// ============================================================================

export interface AzmElevPoint {
  azimuth: number;   // degrees 0-360
  elevation: number; // degrees 0-90
}

/**
 * Returns an array of azimuth/elevation points for a satellite pass.
 */
export async function getPathAzmElev(
  db: ExpoSQLiteDrizzleDB,
  noradId: number,
  start: Date,
  end: Date,
  resolution: number
): Promise<AzmElevPoint[]> {
  // Get satellite TLE
  const sat = db
    .select()
    .from(Satellites)
    .where(eq(Satellites.noradId, noradId))
    .get();

  if (!sat) {
    console.warn(`Satellite ${noradId} not found`);
    return [];
  }

  // Ensure minimum 3 points
  const pointsCount = Math.max(resolution, 3);

  const location = await getLocationFromSettings(db);

  const observerGd = {
    latitude: satellite.degreesToRadians(location.LATITUDE),
    longitude: satellite.degreesToRadians(location.LONGITUDE),
    height: location.ALTITUDE / 1000,
  };

  const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);

  const startMs = start.getTime();
  const endMs = end.getTime();
  const stepMs = (endMs - startMs) / (pointsCount - 1);

  const points: AzmElevPoint[] = [];

  for (let i = 0; i < pointsCount; i++) {
    const t = new Date(startMs + i * stepMs);

    const posVel = satellite.propagate(satrec, t);
    if (!posVel?.position) {
      console.warn('No position returned at', t.toISOString());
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

