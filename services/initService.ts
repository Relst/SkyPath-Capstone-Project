import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadAsyncItems } from '@/services/utils';
import { ensureDatabase } from './dbService';

export async function initApp() {
  console.log('Initializing app...');
  await loadAsyncItems().then(s => console.log("Loaded All Async Items")); // Loads any runtime variables required i.e. Settings, list of satellites to query
  console.log('Async items loaded.');


  await ensureDatabase();          // make sure DB + schema exist
  console.log('Database ensured.');

  return true;
}

