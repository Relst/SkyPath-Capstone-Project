//Pass Service
import * as satellite from 'satellite.js';
import { SatellitePass } from '@/types/satellite';
import {querySatelliteById} from "@/services/dbService";
import {getLocationFromSettings} from "@/services/utils";
import {AzmElevPoint} from "@/types/satellite";
import {getSettings} from "@/services/settingServices";

function getObserverGd(latitude: number, longitude: number, heightKm = 0) {
  return {
    latitude: satellite.degreesToRadians(latitude),
    longitude: satellite.degreesToRadians(longitude),
    height: heightKm,
  };
}

function find0DegCrossing(
  satrec: satellite.SatRec,
  observerGd: any,
  tStart: Date,
  tEnd: Date,
  isRising: boolean
): string {
  let tA = tStart.getTime();
  let tB = tEnd.getTime();

  for (let i = 0; i < 20; i++) {
    const tMid = (tA + tB) / 2;
    const midDate = new Date(tMid);
    const posMid = satellite.propagate(satrec, midDate).position;

    if (!posMid) break;

    const elevMid = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posMid, satellite.gstime(midDate))).elevation
    );

    const posStart = satellite.propagate(satrec, tStart).position;
    if (!posStart) break;

    const elevStart = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posStart, satellite.gstime(tStart))).elevation
    );

    if ((elevStart) * (elevMid) <= 0) tB = tMid;
    else tA = tMid;
  }

  return new Date((tA + tB) / 2).toISOString();
}

export async function computeSatellitePasses(
  tle1: string,
  tle2: string,
  minElevation: number,
  daysLookAhead: number,
  observerLat = -37.0308,
  observerLon = 174.9613422,
  observerHeightKm = 0
): Promise<SatellitePass[]> {
  const satrec = satellite.twoline2satrec(tle1, tle2);
  const observerGd = getObserverGd(observerLat, observerLon, observerHeightKm);

  const passes: SatellitePass[] = [];
  const now = new Date();
  const end = new Date(now.getTime() + daysLookAhead * 24 * 60 * 60 * 1000);

  const maxExtensionMs =  6 * 60 * 60 * 1000; // 6 hour safety margin before force stopping calcs
  const absoluteCutoff = new Date(end.getTime() + maxExtensionMs);

  let t = new Date(now);
  const stepS = 20; // coarse step in seconds
  let inPass = false;

  while ((t < end || inPass ) && t < absoluteCutoff) {
    const tNext = new Date(t.getTime() + stepS * 1000);

    const posVel1 = satellite.propagate(satrec, t);
    const posVel2 = satellite.propagate(satrec, tNext);


    if (!posVel1.position || !posVel2.position) {
      t = tNext;
      continue;
    }

    const elev1 = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posVel1.position, satellite.gstime(t))).elevation
    );
    const elev2 = satellite.radiansToDegrees(
      satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posVel2.position, satellite.gstime(tNext))).elevation
    );

    // detect crossing minElevation
    if ((elev1 - minElevation) * (elev2 - minElevation) < 0) {
      let tA = t.getTime();
      let tB = tNext.getTime();
      let tMid = 0;

      // bisection for minElevation crossing
      for (let i = 0; i < 20; i++) {
        tMid = (tA + tB) / 2;
        const midDate = new Date(tMid);
        const posMid = satellite.propagate(satrec, midDate).position;
        if (!posMid) break;

        const elevMid = satellite.radiansToDegrees(
          satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posMid, satellite.gstime(midDate))).elevation
        );

        if ((elev1 - minElevation) * (elevMid - minElevation) <= 0) tB = tMid;
        else tA = tMid;
      }

      const eventTime = new Date(tMid);

      if (elev1 < elev2) {
        const searchStart = new Date(t.getTime() - 300000);
        const aos0Time = find0DegCrossing(satrec, observerGd, searchStart, eventTime, true);

        passes.push({
          aos: eventTime.toISOString(),
          los: '',
          aos0: aos0Time,
          los0: '',
          maxElevation: 0,
          maxElevationTime: '',
          duration: 0,
        });
        inPass = true;
      } else {
        const lastPass = passes[passes.length - 1];
        if (lastPass) {
          lastPass.los = eventTime.toISOString();
          const searchEnd = new Date(eventTime.getTime() + 300000);
          lastPass.los0 = find0DegCrossing(satrec, observerGd, eventTime, searchEnd, false);

          // --- BISECTION SEARCH FOR MAX ELEVATION ---
          let maxElev = -Infinity;
          let maxTime = new Date(lastPass.aos).getTime();
          let tLow = new Date(lastPass.aos).getTime();
          let tHigh = new Date(lastPass.los).getTime();

          for (let iter = 0; iter < 20; iter++) {
            const t1 = tLow + (tHigh - tLow) / 3;
            const t2 = tHigh - (tHigh - tLow) / 3;

            const pos1 = satellite.propagate(satrec, new Date(t1)).position;
            const pos2 = satellite.propagate(satrec, new Date(t2)).position;

            if (!pos1 || !pos2) break;

            const elev1 = satellite.radiansToDegrees(
              satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(pos1, satellite.gstime(new Date(t1)))).elevation
            );
            const elev2 = satellite.radiansToDegrees(
              satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(pos2, satellite.gstime(new Date(t2)))).elevation
            );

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

          lastPass.maxElevation = maxElev;
          lastPass.maxElevationTime = new Date(maxTime).toISOString();
          lastPass.duration = (new Date(lastPass.los).getTime() - new Date(lastPass.aos).getTime()) / 1000;
        }
        inPass = false;
      }
    }

    t = tNext;
  }

  const filteredPasses = passes.filter(pass =>
  pass.aos &&
  pass.los &&
  pass.aos0 &&
  pass.los0 &&
  pass.maxElevationTime &&
  isFinite(pass.maxElevation) &&
  pass.duration >= 0
  );

  if (filteredPasses.length < passes.length) {
    alert(
      'Incomplete pass calculation detected. The prediction window may be too short. Consider increasing the lookahead period.'
    );
  }

  return filteredPasses;
}


export async function computeSatellitePassesForSatellite(noradId : number, daysLookAhead : number){
  let satellite = await querySatelliteById(noradId);

  if (!satellite) {
    return [];
  }
  let settings = await getSettings();
  const minElevation = settings.MIN_ELEVATION;

  let lat = settings.LOCATION.LATITUDE;
  let long = settings.LOCATION.LONGITUDE;
  let alt = settings.LOCATION.ALTITUDE;
  return computeSatellitePasses(satellite.tle1, satellite.tle2, minElevation, daysLookAhead, lat, long, alt);
}



/**
 * Returns an array of azimuth/elevation points for a satellite pass.
 * start: pass start time (AOS)
 * end: pass end time (LOS)
 * resolution: number of points along the pass (minimum 3) i.e. Start 1-point End
 */
export async function getPathAzmElev(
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

  let location = await getLocationFromSettings();
  //console.log("Observer location from settings:", location);

  const observerLat = location.LATITUDE;
  const observerLon = location.LONGITUDE;
  const observerHeightKm = location.ALTITUDE;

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
    if (!posVel.position) {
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
