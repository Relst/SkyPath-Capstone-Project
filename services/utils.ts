import AsyncStorage from "@react-native-async-storage/async-storage";
import {DEFAULT_USER_SETTINGS, LOCATION, USER_SETTINGS, validateSettings} from "@/types/Settings";


export async function getSettings() : Promise<USER_SETTINGS> {
    let settingsString = await AsyncStorage.getItem('userSettings');
    if (settingsString !== null) {
        let parsed = JSON.parse(settingsString);
        //console.log(parsed);
        let valid = validateSettings(parsed)
        //valid ? console.log("Settings loaded and valid.") : console.log("Settings loaded but invalid, loading defaults.");
        return valid ? parsed : DEFAULT_USER_SETTINGS;

    } else {
        console.log("Settings not found, loading defaults.");
        return DEFAULT_USER_SETTINGS;
    }
}


export async function setSettings(newSettings: USER_SETTINGS) {
    let valid = validateSettings(newSettings);
    if (valid) {
        await AsyncStorage.setItem('userSettings', JSON.stringify(newSettings));
        console.log("Settings saved.");
    }
}


export async function loadAsyncItems() {
    loadSettings().then((settings) => console.log("Settings loaded:", settings));
    return true;
}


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
  return settings.Location;
}