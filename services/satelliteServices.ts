import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Get all satellites stored in AsyncStorage
 */
export async function getAllSatellites() {
  const keys = await AsyncStorage.getAllKeys();
  const satKeys = keys.filter(k => k.startsWith('satellite:'));
  const satData = await AsyncStorage.multiGet(satKeys);
  return satData.map(([_, value]) => JSON.parse(value));
}

/**
 * Get a single satellite by ID
 */
export async function getSatelliteById(id) {
  const data = await AsyncStorage.getItem(`satellite:${id}`);
  return data ? JSON.parse(data) : null;
}

/**
 * Get TLE lines for a satellite (ready for sgp4)
 */
export async function getTLEForSGP4(id) {
  const sat = await getSatelliteById(id);
  if (!sat) throw new Error(`Satellite ${id} not found`);
  return [sat.line1, sat.line2];
}
