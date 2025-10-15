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

  const elevStart = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(
        satellite.propagate(satrec, tStart)?.position!,
        satellite.gstime(tStart)
      )).elevation
    );

  for (let i = 0; i < 20; i++) {
    const tMid = (t1 + t2) / 2;
    const midDate = new Date(tMid);
    const posMid = satellite.propagate(satrec, midDate)?.position;
    if (!posMid) {
      alert("Issue with propagation within Satellite Pass calculation")
      break
    };

    const elevMid = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(
          posMid,
          satellite.gstime(midDate)
      )).elevation
    );


    if ((elevStart - crossingDeg) * (elevMid - crossingDeg) <= 0) t2 = tMid;
    else t1 = tMid;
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
 * Finds and refines the time for max elevation between a satellites aos and los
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
 * Returns a Date object which gives the rough time that satellite reached X degrees.
*/
function backtrackTillXDeg(
  satrec: satellite.SatRec,
  observerGd: any,
  time : Date,
  stepSize : number,
  elevationThreshold : number = 0
){
  let backStart = new Date(time.getTime() - stepSize);
  const initalBackStart = backStart;
  const maxExtensionMs = 24 * 60 * 60 * 1000; // 6 hour safety margin
  const absoluteCutoff = new Date(backStart.getTime() - maxExtensionMs);
  while (getElevationAtTime(satrec, observerGd, backStart) > elevationThreshold) {
      backStart = new Date(backStart.getTime() - stepSize);
      if (backStart > absoluteCutoff) {
        return initalBackStart;
      }
  }
  return backStart;
}

export async function computeSatellitePasses(
  tle1: string,
  tle2: string,
  minElevation: number,
  daysLookAhead: number,
  observerLat = -37.0308,
  observerLon = 174.9613422,
  observerHeightKm = 0,
  onProgress?: (passCount: SatellitePass[]) => void,
  signal?: { cancelled: boolean }
): Promise<SatellitePass[]> {
  const satrec = satellite.twoline2satrec(tle1, tle2);
  const observerGd = getObserverGd(observerLat, observerLon, observerHeightKm);
  // console.log("Computing passes for observer at:", observerLat, observerLon, observerHeightKm);
  const passes: SatellitePass[] = [];
  const now = new Date();
  const end = new Date(now.getTime() + daysLookAhead * 24 * 60 * 60 * 1000);

  const extensionHours = 6;
  const maxExtensionMs = extensionHours * 60 * 60 * 1000; // 6 hour safety margin
  const absoluteCutoff = new Date(end.getTime() + maxExtensionMs);

  let t = new Date(now);
  const stepS = await getStepSizeFromSettings();
  const estimatedIterations = (daysLookAhead * 24 * 60 * 60) / stepS;

  console.log(`Step Size ${stepS}, Estimated Iterations ${estimatedIterations}\n`)

  const initialElevation = getElevationAtTime(satrec, observerGd, t);

  if (initialElevation > 0) {
    t = backtrackTillXDeg(satrec, observerGd, t, 300000, 0);
  }

  // To show satellite passes up to 30 mins into the future
  t = new Date(t.getTime() - 30 * 60 * 1000)

  let prevElev = getElevationAtTime(satrec, observerGd, t);
  while (t < end && t < absoluteCutoff) {
    if (signal?.cancelled) {
      console.log("KILLED")
      break;
    }

    const tNext = new Date(t.getTime() + stepS * 1000);


    const elev1 = prevElev;
    const elev2 = getElevationAtTime(satrec, observerGd, tNext);

    prevElev = elev2;

    if (!isFinite(elev1) || !isFinite(elev2)) {
      t = tNext;
      continue;
    }

    // Detect crossing minElevation threshold
    if ((elev1 - minElevation) * (elev2 - minElevation) < 0) {

      if (elev1 < elev2) {
        // Rising pass detected - calculate entire pass
        const aosMinElev = refineXDegCrossing(satrec, observerGd, t, tNext, minElevation);

        // Backtrack to find 0-degree crossing (AOS0)
        const searchStart = new Date(t.getTime() - 300000);
        const aos0Time = refineXDegCrossing(satrec, observerGd, searchStart, aosMinElev, 0);

        // Continue forward from AOS to find LOS crossing
        let searchTime = new Date(aosMinElev.getTime() + stepS * 1000);
        let losMinElev: Date | null = null;

        let prevElevSearch1 = getElevationAtTime(satrec, observerGd, searchTime);

        while (searchTime < absoluteCutoff) {
          if(signal?.cancelled) {
            console.log("Breaking inner loop");
            break;
          }
          const tSearchNext = new Date(searchTime.getTime() + stepS * 1000);

          const elevSearch1 = prevElevSearch1
          const elevSearch2 = getElevationAtTime(satrec, observerGd, tSearchNext);

          prevElevSearch1 = elevSearch2;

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
          // Find 0-degree crossing after LOS (LOS0)
          const searchEnd = backtrackTillXDeg(satrec, observerGd, losMinElev, -300000, 0);
          const los0Time = refineXDegCrossing(satrec, observerGd, losMinElev, searchEnd, 0);

          // Calculate max elevation between AOS and LOS
          const { maxElevation, maxTime } = refineMaxElevation(satrec, observerGd, aosMinElev, losMinElev);

          // Create complete pass
          passes.push({
            aos: aosMinElev.toISOString(),
            los: losMinElev.toISOString(),
            aos0: aos0Time.toISOString(),
            los0: los0Time.toISOString(),
            maxElevation: maxElevation,
            maxElevationTime: maxTime.toISOString(),
            duration: (losMinElev.getTime() - aosMinElev.getTime()) / 1000,
          });

          const retPasses = filterPasses(passes);
          if (onProgress) onProgress(retPasses);
          await new Promise(resolve => setTimeout(resolve, 10));
          // Jump to end of pass to continue searching
          t = new Date(losMinElev.getTime() + stepS * 1000);
          continue;
        }
      }
    }
    t = tNext;
  }

  // Filter out incomplete passes (shouldn't be any with this approach)
  const filteredPasses = filterPasses(passes);

  if (filteredPasses.length < passes.length) {
    console.warn(
      'Incomplete pass calculation detected. The prediction window may be too short. Consider increasing the lookahead period.'
    );
  }

  return filteredPasses;
}

export async function computeSatellitePassesALT(
  tle1: string,
  tle2: string,
  minElevation: number,
  daysLookAhead: number,
  observerLat = -37.0308,
  observerLon = 174.9613422,
  observerHeightKm = 0,
  onProgress?: (passCount: SatellitePass[]) => void
): Promise<SatellitePass[]> {
  const satrec = satellite.twoline2satrec(tle1, tle2);
  const observerGd = getObserverGd(observerLat, observerLon, observerHeightKm);

  const passes: SatellitePass[] = [];
  const now = new Date();
  const end = new Date(now.getTime() + daysLookAhead * 24 * 60 * 60 * 1000);

  const maxExtensionMs = 6 * 60 * 60 * 1000;
  const absoluteCutoff = new Date(end.getTime() + maxExtensionMs);

  let t = new Date(now);
  const stepS = 20;

  // Check if we're already in a pass at start
  const initialElevation = getElevationAtTime(satrec, observerGd, t);
  if (initialElevation > 0) {
    t = backtrackTillXDeg(satrec, observerGd, t, 300000, 0);
  }

  t = new Date(t.getTime() - 24 * 60 * 60 * 1000);

  // Progress tracking with batching
  let passCount = 0;

  // Cache previous elevation to avoid recalculation
  let prevElev = getElevationAtTime(satrec, observerGd, t);

  while (t < end && t < absoluteCutoff) {
    const tNext = new Date(t.getTime() + stepS * 1000);

    // Reuse previous calculation as current
    const elev1 = prevElev;
    const elev2 = getElevationAtTime(satrec, observerGd, tNext);

    // Cache for next iteration
    prevElev = elev2;

    if (!isFinite(elev1) || !isFinite(elev2)) {
      t = tNext;
      continue;
    }

    // Detect crossing minElevation threshold (rising edge only)
    if (elev1 < minElevation && elev2 >= minElevation) {
      // Rising pass detected
      const aosMinElev = refineXDegCrossing(satrec, observerGd, t, tNext, minElevation);

      // Backtrack to find 0-degree crossing (AOS0)
      const searchStart = new Date(t.getTime() - 300000);
      const aos0Time = refineXDegCrossing(satrec, observerGd, searchStart, aosMinElev, 0);

      // Continue forward from AOS to find LOS crossing
      let searchTime = new Date(aosMinElev.getTime() + stepS * 1000);
      let losMinElev: Date | null = null;

      // Cache elevation for inner loop
      let innerPrevElev = getElevationAtTime(satrec, observerGd, searchTime);

      while (searchTime < absoluteCutoff) {
        const tSearchNext = new Date(searchTime.getTime() + stepS * 1000);

        const elevSearch1 = innerPrevElev;
        const elevSearch2 = getElevationAtTime(satrec, observerGd, tSearchNext);

        innerPrevElev = elevSearch2;

        if (!isFinite(elevSearch1) || !isFinite(elevSearch2)) {
          searchTime = tSearchNext;
          continue;
        }

        // Found falling crossing
        if (elevSearch1 >= minElevation && elevSearch2 < minElevation) {
          losMinElev = refineXDegCrossing(satrec, observerGd, searchTime, tSearchNext, minElevation);
          break;
        }

        searchTime = tSearchNext;
      }

      if (losMinElev) {
        // Find 0-degree crossing after LOS (LOS0)
        const searchEnd = backtrackTillXDeg(satrec, observerGd, losMinElev, -300000, 0);
        const los0Time = refineXDegCrossing(satrec, observerGd, losMinElev, searchEnd, 0);

        // Calculate max elevation between AOS and LOS
        const { maxElevation, maxTime } = refineMaxElevation(satrec, observerGd, aosMinElev, losMinElev);

        // Create complete pass
        passes.push({
          aos: aosMinElev.toISOString(),
          los: losMinElev.toISOString(),
          aos0: aos0Time.toISOString(),
          los0: los0Time.toISOString(),
          maxElevation: maxElevation,
          maxElevationTime: maxTime.toISOString(),
          duration: (losMinElev.getTime() - aosMinElev.getTime()) / 1000,
        });

        passCount++;
        if (onProgress) onProgress(filterPasses(passes));
        // Jump to end of pass to continue searching
        t = new Date(losMinElev.getTime() + stepS * 1000);
        prevElev = getElevationAtTime(satrec, observerGd, t);
        continue;
      }
    }

    t = tNext;
  }

  // Final progress update
  const filteredPasses = filterPasses(passes);
  if (onProgress) onProgress(filteredPasses.length);

  if (filteredPasses.length < passes.length) {
    console.warn(
      'Incomplete pass calculation detected. The prediction window may be too short. Consider increasing the lookahead period.'
    );
  }

  return filteredPasses;
}



function filterPasses(passes : SatellitePass[]){
  const filteredPasses = passes.filter(pass =>
    pass.aos &&
    pass.los &&
    pass.aos0 &&
    pass.los0 &&
    pass.maxElevationTime &&
    isFinite(pass.maxElevation) &&
    pass.duration >= 0
  );
  return filteredPasses;
}


export async function computeSatellitePassesForSatellite(db : ExpoSQLiteDrizzleDB, noradId : number, daysLookAhead : number, onProgress?: (passCount: SatellitePass[]) => void , signal? : {cancelled : boolean}){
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
  let alt = location.ALTITUDE / 1000; // convert m to km

  console.log("Location is :" , location);
  return computeSatellitePasses(satellite.tle1, satellite.tle2, minElevation, daysLookAhead, lat, long, alt, onProgress, signal);
}



/**
 * Returns an array of azimuth/elevation points for a satellite pass.
 * start: pass start time (AOS)
 * end: pass end time (LOS)
 * resolution: number of points along the pass (minimum 3) i.e. Start 1-point End
 */
export async function getPathAzmElev(
  db: ExpoSQLiteDrizzleDB,
  start: Date,
  end: Date,
  tle1: string,
  tle2: string,
  resolution: number
): Promise<AzmElevPoint[]> {
  //console.log("getPathAzmElev called with:", { start, end, resolution });

  // Ensure minimum 3 points
  const pointsCount = Math.max(resolution, 3);
  //console.log("Using pointsCount:", pointsCount);

  let location = await getLocationFromSettings(db);
  //console.log("Observer location from settings:", location);

  const observerLat = location.LATITUDE;
  const observerLon = location.LONGITUDE;
  const observerHeightKm = location.ALTITUDE / 1000; // convert m to km

  const satrec = satellite.twoline2satrec(tle1, tle2);
  //console.log("Created satrec:", satrec);

  const observerGd = {
    latitude: satellite.degreesToRadians(observerLat),
    longitude: satellite.degreesToRadians(observerLon),
    height: observerHeightKm,
  };
  //console.log("ObserverGd (radians):", observerGd);

  const startMs = start.getTime();
  const endMs = end.getTime();
  const stepMs = (endMs - startMs) / (pointsCount - 1); // divide pass into (pointsCount-1) steps
  //console.log("Time range:", { startMs, endMs, stepMs });

  const points: AzmElevPoint[] = [];

  for (let i = 0; i < pointsCount; i++) {
    const t = new Date(startMs + i * stepMs);
    //console.log(`Iteration ${i + 1}/${pointsCount} at time:`, t.toISOString());

    const posVel = satellite.propagate(satrec, t);
    if (!posVel?.position) {
      alert("No position returned by propagation")
      //console.warn("No position returned at", t.toISOString(), posVel);
      continue;
    }
    //console.log("Position (ECI):", posVel.position);

    const gmst = satellite.gstime(t);
    //console.log("GMST:", gmst);

    const ecf = satellite.eciToEcf(posVel.position, gmst);
    //console.log("ECI→ECF:", ecf);

    const look = satellite.ecfToLookAngles(observerGd, ecf);
    //console.log("Look angles (radians):", look);

    const azDeg = satellite.radiansToDegrees(look.azimuth);
    const elDeg = satellite.radiansToDegrees(look.elevation);
    //console.log("Look angles (degrees):", { azDeg, elDeg });

    points.push({
      azimuth: azDeg,
      elevation: elDeg,
    });
  }
  return points;
}
