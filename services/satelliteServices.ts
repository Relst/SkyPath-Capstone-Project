import {getOldestUpdatedSatellite, getOldestUpdatedSatelliteFiltered, insertSatellitesSimultaneously} from './dbService';

const CELESTRAK_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle';
const UPDATE_THRESHOLD_MS = 72 * 60 * 60 * 1000; // 72 hours

/**
 * Fetch TLE data from Celestrak
 */
async function fetchAllSatellites(): Promise<{ name: string, tle1: string, tle2: string, noradId: number }[]> {
  console.log('Fetching all active satellites from Celestrak...');
  const response = await fetch(CELESTRAK_URL);
  const text = await response.text();

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  console.log(`Total lines received: ${lines.length}`);

  const satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i];
    const tle1 = lines[i + 1];
    const tle2 = lines[i + 2];
    const noradId = parseInt(tle2.slice(2, 7)); // crude NORAD ID extract

    satellites.push({ name, tle1, tle2, noradId });
    if ((i / 3 + 1) <= 5) { // log first 5 satellites as a sample
      console.log(`Satellite ${i / 3 + 1}: ${name} (${noradId})`);
    }
  }

  console.log(`Fetched ${satellites.length} satellites in total`);
  return satellites;
}

/**
 * Fetch TLE data for a specific NORAD ID from Celestrak
 */
export async function fetchSatellitesById(noradIds: number[]): Promise<{ name: string; tle1: string; tle2: string; noradId: number }[]> {
  console.log('Fetching specific satellites from Celestrak by NORAD ID:', noradIds);

  const satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  for (const id of noradIds) {
    try {
      console.log(`Fetching NORAD ID ${id}...`);
      const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${encodeURIComponent(id)}&FORMAT=TLE`;
      const response = await fetch(url);
      const text = await response.text();

      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

      if (lines.length >= 3) {
        const [name, tle1, tle2] = lines;
        satellites.push({ name, tle1, tle2, noradId: id });
        console.log(`Fetched: ${name} (${id})`);
      } else {
        console.warn(`No TLE data found for NORAD ID ${id}`);
      }
    } catch (err) {
      console.error(`Failed to fetch satellite ${id}:`, err);
    }
  }

  console.log(`Fetched ${satellites.length} satellites out of requested ${noradIds.length}`);
  return satellites;
}


function formatLocalUTCStyle(date: Date | number) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'short', // shows GMT+12, PDT, etc.
  }).format(new Date(date));
}

/**
 * Refresh satellites in database based on query list
 */
export async function refreshSatellitesIfNeeded(querySatellites: number[] | 'ALL', force: Boolean = false) {
  console.log('Starting refreshSatellitesIfNeeded with query:', querySatellites);

  const now = Date.now();
  const threshold = now - UPDATE_THRESHOLD_MS;
  console.log('Update threshold:', formatLocalUTCStyle(threshold));

  const isAll = (querySatellites === 'ALL');

  const oldestUpdateTime = isAll ? await getOldestUpdatedSatellite() :
      await getOldestUpdatedSatelliteFiltered(querySatellites);

  const shouldUpdate = oldestUpdateTime < threshold;

  console.log(
  'Oldest satellite timestamp:',
  formatLocalUTCStyle(oldestUpdateTime),
  'Should update?',
  shouldUpdate
);

  if (shouldUpdate || force) {
    (await isAll) ? updateSimultaneous(fetchAllSatellites) : updateSimultaneous(fetchSatellitesById, querySatellites)
  } else {
    console.log('No satellites need updating');
  }

  console.log('refreshSatellitesIfNeeded complete');
}


export async function updateSimultaneous(
  fetchFn:
    | (() => Promise<{ name: string; tle1: string; tle2: string; noradId: number }[]>)
    | ((ids: number[]) => Promise<{ name: string; tle1: string; tle2: string; noradId: number }[]>),
  queryIds?: number[]
) {
  console.log('updateSimultaneous: fetching satellites...');

  const now = Date.now();
  let satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  if (queryIds && queryIds.length > 0) {
    console.log('Fetching satellites by ID');
    satellites = await (fetchFn as (ids: number[]) => Promise<any[]>)(queryIds);
  } else {
    console.log('Fetching All satellites');
    satellites = await (fetchFn as () => Promise<any[]>)();
  }

  console.log(`Fetched ${satellites.length} satellites. Inserting into DB...`);

  await insertSatellitesSimultaneously(satellites, now);

  console.log('All satellites inserted/updated successfully at', new Date(now).toUTCString());
}
