import AsyncStorage from "@react-native-async-storage/async-storage";
import {LOCATION, USER_SETTINGS} from "@/types/Settings";
import {getSettings} from "@/services/settingServices";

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

export async function getLocationFromSettings(): Promise<LOCATION> {
  const settings = await getSettings();
  return settings.LOCATION;
}

export function azimuthToCompass(deg: number): string {
    const directions = [
      'N','NNE','NE','ENE','E','ESE','SE','SSE',
      'S','SSW','SW','WSW','W','WNW','NW','NNW'
    ];
    const index = Math.round(deg / 22.5) % 16;
    return directions[index];
}