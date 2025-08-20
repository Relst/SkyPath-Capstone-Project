import satellitesConfig from '@/assets/satellites.json';
import AsyncStorage from "@react-native-async-storage/async-storage";

export let LIST_OF_SATELLITES: { name: string; id: string }[] = [];

export async function loadAsyncItems() {
  try {
    if (satellitesConfig.querySatellites) {
      LIST_OF_SATELLITES = satellitesConfig.querySatellites;
      if (LIST_OF_SATELLITES.length == 0) {
          await AsyncStorage.setItem("querySatellites", "ALL");
      }
      else{
        await AsyncStorage.setItem("querySatellites", JSON.stringify(LIST_OF_SATELLITES));
      }

      const stored = await AsyncStorage.getItem("querySatellites")
      console.log('Loaded satellites:', stored);
    } else {
      throw new Error('Invalid satellites.json format');
    }
  } catch (err) {
    console.error('Failed to load async items:', err);
  }
}




//Other UTILS
export function degreesToRadians(degrees : number) {
  return degrees * (Math.PI / 180);
}

export function radiansToDegrees(radians: number) {
  return radians * (180 / Math.PI);
}