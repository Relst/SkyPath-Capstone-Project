import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadAsyncItems } from '@/services/utils';
import { ensureDatabase } from './dbService';
import { refreshSatellitesIfNeeded } from '@/services/satelliteServices';

export async function initApp() {
  console.log('Initializing app...');
  await loadAsyncItems();

  // get the stored query satellites list
  const queryString = await AsyncStorage.getItem('querySatellites');
  let querySatellites: number[] | 'ALL' = 'ALL';

  if (queryString && queryString !== 'ALL') {
    try {
      const storedList = JSON.parse(queryString);
      querySatellites = storedList.map((s: { id: string }) => parseInt(s.id));
      console.log('Loaded querySatellites from AsyncStorage:', querySatellites);
    } catch (err) {
      console.error('Failed to parse querySatellites, defaulting to all', err);
      querySatellites = 'ALL';
    }
  } else {
    console.log('No specific query satellites stored, using all');
  }

  await ensureDatabase();          // make sure DB + schema exist
  await refreshSatellitesIfNeeded(querySatellites); // fetch/update satellites if outdated

  console.log('App initialization complete');
}
