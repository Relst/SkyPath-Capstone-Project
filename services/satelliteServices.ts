import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Get all satellites stored in AsyncStorage
 */
export async function getAllSatellites() {
  const keys = await AsyncStorage.getAllKeys();
  const satKeys = keys.filter(k => k.startsWith('satellite:'));
  const satData = await AsyncStorage.multiGet(satKeys);
  return satData
  .map(([_, value]) => value ? JSON.parse(value) : null)
  .filter((sat): sat is NonNullable<typeof sat> => sat !== null);
}

/**
 * Get a single satellite by ID
 */
export async function getSatelliteById(id : string) {
  const data = await AsyncStorage.getItem(`satellite:${id}`);
  return data ? JSON.parse(data) : null;
}

/**
 * Get TLE lines for a satellite (ready for sgp4)
 */
export async function getTLEForSGP4(id : string) {
  const sat = await getSatelliteById(id);
  if (!sat) throw new Error(`Satellite ${id} not found`);
  return [sat.line1, sat.line2];
}
