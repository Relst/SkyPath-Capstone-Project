import AsyncStorage from "@react-native-async-storage/async-storage";
import {LOCATION, USER_SETTINGS, DEFAULT_USER_SETTINGS} from "@/types/Settings";
import {getSettings, setSettings} from "@/services/settingServices";
import * as LocationServices from 'expo-location';
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";
import {
    getSatelliteName,
    getCatalogNumber,
    getCOSPAR,
    getClassification,
    getIntDesignatorYear,
    getIntDesignatorLaunchNumber,
    getIntDesignatorPieceOfLaunch,
    getEpochYear,
    getEpochDay,
    getFirstTimeDerivative,
    getSecondTimeDerivative,
    getBstarDrag,
    getOrbitModel,
    getTleSetNumber,
    getChecksum1,
    getInclination,
    getRightAscension,
    getEccentricity,
    getPerigee,
    getMeanAnomaly,
    getMeanMotion,
    getRevNumberAtEpoch,
    getChecksum2,
    isValidTLE, parseTLE
} from "tle.js";


export async function loadSettings(): Promise<USER_SETTINGS> {
  const settings = await getSettings();
  await AsyncStorage.setItem('userSettings', JSON.stringify(settings));
  return settings;
}


export const normalizedLongitude = (lon: number) => {
    // Normalize longitude to be within the range of -180 to 180 degrees
    return (((lon + 180) % 360 + 360) % 360) - 180;
}


//Other UTILS
export function degreesToRadians(degrees : number) {
  return degrees * (Math.PI / 180);
}

export function radiansToDegrees(radians: number) {
  return radians * (180 / Math.PI);
}

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export async function getLocationFromSettings(db : ExpoSQLiteDrizzleDB): Promise<LOCATION> {
  const settings = await getSettings();
  // console.log("Getting location from settings:", settings);
  if (settings.LOCATION_MODE === "LiveTracking" || settings.LOCATION_MODE === "LiveTrackingCustomAltitude") {
    let { status } = await LocationServices.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      alert('Permission to access live location was denied, reverting to Custom Location');
      settings.LOCATION_MODE = "CustomLocation";
      await setSettings(settings, db);
      return settings.LOCATION;
    }
    let currentLocation = await LocationServices.getLastKnownPositionAsync({});
    // console.log("Current location:", currentLocation);
    if (!currentLocation) {
      alert('Could not get current location, reverting to Custom Location');
      settings.LOCATION_MODE = "CustomLocation";
      await setSettings(settings, db);
      return settings.LOCATION;
    }
    return {
      LATITUDE: currentLocation.coords.latitude,
      LONGITUDE: currentLocation.coords.longitude,
      ALTITUDE:
        settings.LOCATION_MODE === "LiveTrackingCustomAltitude" && typeof settings.CUSTOM_ALTITUDE === "number"
          ? settings.CUSTOM_ALTITUDE
          : (currentLocation.coords.altitude ?? DEFAULT_USER_SETTINGS.LOCATION.ALTITUDE),
    };
  }
  return settings.LOCATION;
}

export async function getStepSizeFromSettings(): Promise<number> {
  const settings = await getSettings();
  switch (settings.PREDICTION_QUALITY) {
    case "Accurate":
      return 10; // 10 seconds
    case "Balanced":
      return 20; // 20 seconds
    case "Performance":
      return 50; // 50 seconds
    case "Fast":
      return 100; // 100 seconds
  }
  return 20; // default to Balanced if something goes wrong
}

export function azimuthToCompass(deg: number): string {
    const directions = [
      'N','NNE','NE','ENE','E','ESE','SE','SSE',
      'S','SSW','SW','WSW','W','WNW','NW','NNW'
    ];
    const index = Math.round(deg / 22.5) % 16;
    return directions[index];
}
export function formatTimeUntil(aosIso: string, losIso: string, now: number = Date.now()){
    const aos = new Date(aosIso).getTime();
    const los = new Date(losIso).getTime();

    if (now < aos) {
    // Pass hasn't started yet
    let diff = aos - now;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `Starts in: ${days}d ${hrs}h`;
    if (hrs > 0) return `Starts in: ${hrs}h ${mins}m ${secs}`;
    if (mins > 0) return `Starts in: ${mins}m ${secs}s`;
    return `Starts in: ${secs}s`;
  } else if (now > los) {
    // Pass has ended
    let diff = now - los;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `Completed: ${days}d ${hrs}h ago`;
    if (hrs > 0) return `Completed: ${hrs}h ${mins}m ${secs} ago`;
    if (mins > 0) return ` Completed: ${mins}m ${secs}s ago`;
    return `${secs}s ago`;
  } else {
    // Currently passing
    let diff = los - now;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `Ends in, ${days}d ${hrs}h`;
    if (hrs > 0) return `Ends in, ${hrs}h ${mins}m ${secs}`;
    if (mins > 0) return `Ends in, ${mins}m ${secs}s`;
    return `Ends in, now, ${secs}s`;
  }
};

export function formatTimeUntilForDetails(aosIso: string, losIso: string){
    const now = Date.now();
    const aos = new Date(aosIso).getTime();
    const los = new Date(losIso).getTime();

    if (now < aos) {
    // Pass hasn't started yet
    let diff = aos - now;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `in ${days}d ${hrs}h`;
    if (hrs > 0) return `in ${hrs}h ${mins}m ${secs}`;
    if (mins > 0) return `in ${mins}m ${secs}s`;
    return `in ${secs}s`;
  } else if (now > los) {
    // Pass has ended
    let diff = now - los;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `${days}d ${hrs}h ago`;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs} ago`;
    if (mins > 0) return `${mins}m ${secs}s ago`;
    return `${secs}s ago`;
  } else {
    // Currently passing
    let diff = los - now;
    const secs = Math.floor(diff / 1000) % 60;
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `now, ${days}d ${hrs}h left`;
    if (hrs > 0) return `now, ${hrs}h ${mins}m ${secs} left`;
    if (mins > 0) return `now, ${mins}m ${secs}s left`;
    return `now, ${secs}s left`;
  }
  };


export interface TLEData {
  // Satellite identification
  catalogNumber: number;
  cospar: string;
  classification: string;

  // International designator
  intDesignatorYear: number;
  intDesignatorLaunchNumber: number;
  intDesignatorPieceOfLaunch: string;

  // Epoch
  epochYear: number;
  epochDay: number;
  epochTimestamp: number;
  epoch: string;

  // Motion derivatives
  firstTimeDerivative: number;
  secondTimeDerivative: number;
  bstarDrag: number;

  // TLE metadata
  orbitModel: number;
  tleSetNumber: number;
  checksum1: number;

  // Orbital elements (Line 2)
  inclination: number;
  rightAscension: number;
  eccentricity: number;
  perigee: number;
  meanAnomaly: number;
  meanMotion: number;
  revNumberAtEpoch: number;
  checksum2: number;
}

/*Takes in two TLE strings and returns an object with all tle data
 */


export function getTleObject(twoLineTLE: string): TLEData | undefined {
  const tle = parseTLE(twoLineTLE);
  if (!isValidTLE(tle)) {
    return undefined;
  }

  function calculateEpochTimestamp(year: number, dayOfYear: number): number {
      const currentYear = new Date().getUTCFullYear()
      const centuryPrefix = currentYear.toString().slice(0,2);
      const trueYear = parseInt(centuryPrefix + year.toString().padStart(2, '0'));
      const startOfYear = new Date(Date.UTC(trueYear, 0, 1,0,0,0,0));
      console.log(startOfYear);


      const millisecondsPerDay = 24 * 60 * 60 * 1000;
      const epochTimestamp = startOfYear.getTime() + (dayOfYear - 1) * millisecondsPerDay;
      console.log(new Date(epochTimestamp));
      return epochTimestamp;
  }



  try {
    return {
      catalogNumber: getCatalogNumber(tle),
      cospar: getCOSPAR(tle, false),
      classification: getClassification(tle),

      // International designator
      intDesignatorYear: getIntDesignatorYear(tle),
      intDesignatorLaunchNumber: getIntDesignatorLaunchNumber(tle),
      intDesignatorPieceOfLaunch: getIntDesignatorPieceOfLaunch(tle),

      // Epoch
      epochYear: getEpochYear(tle),
      epochDay: getEpochDay(tle),
      epochTimestamp: calculateEpochTimestamp(getEpochYear(tle), getEpochDay(tle)),
      epoch: tle.tle[0].slice(18, 32),

      // Motion derivatives
      firstTimeDerivative: getFirstTimeDerivative(tle),
      secondTimeDerivative: getSecondTimeDerivative(tle),
      bstarDrag: getBstarDrag(tle),

      // TLE metadata
      orbitModel: getOrbitModel(tle),
      tleSetNumber: getTleSetNumber(tle),
      checksum1: getChecksum1(tle),

      // Orbital elements (Line 2)
      inclination: getInclination(tle),
      rightAscension: getRightAscension(tle),
      eccentricity: getEccentricity(tle),
      perigee: getPerigee(tle),
      meanAnomaly: getMeanAnomaly(tle),
      meanMotion: getMeanMotion(tle),
      revNumberAtEpoch: getRevNumberAtEpoch(tle),
      checksum2: getChecksum2(tle),
    };
  } catch (error) {
    console.error('Error parsing TLE:', error);
    return undefined;
  }
}