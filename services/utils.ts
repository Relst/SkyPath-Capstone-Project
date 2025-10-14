import AsyncStorage from "@react-native-async-storage/async-storage";
import {LOCATION, USER_SETTINGS, DEFAULT_USER_SETTINGS} from "@/types/Settings";
import {getSettings, setSettings} from "@/services/settingServices";
import * as LocationServices from 'expo-location';
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";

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