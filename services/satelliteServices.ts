import {
  getOldestUpdatedSatellite,
  getOldestUpdatedSatelliteFiltered,
  getCanQuerySatelliteIds,
  getAllSatelliteIds
} from './dbService';
import { getSettings } from "@/services/settingServices";
import { REFRESH } from "@/types/Settings";
import { fetchAndStoreAllSatellites, fetchAndStoreSatellitesById } from "@/services/dbService";

export function formatLocalUTCStyle(date: Date | number) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }).format(new Date(date));
}


export type RefreshResult = {
  didUpdate: boolean;
  inserted: number;
  updated: number;
  total: number;
  lastUpdated?: number;
};


/**
 * Refresh satellites in database based on query list or all, depending on settings
 */
export async function refreshSatellitesIfNeeded(): Promise<RefreshResult> {
  const settings = await getSettings();
  console.log(`Refresh Method : ${settings.REFRESH_METHOD}`)

  const isAll = settings.REFRESH_METHOD == REFRESH.ALL

  const satelliteIds = isAll ? await getAllSatelliteIds() : await getCanQuerySatelliteIds();
  console.log(`Satellite IDs to check: ${satelliteIds.length}`);

  if (satelliteIds.length === 0) {
    console.log('No satellites in DB to update, skipping refresh.');
    return { didUpdate: false, inserted: 0, updated: 0, total: 0 };
  }


  const now = Date.now();
  const threshold = now - settings.TIME_TO_UPDATE * 60 * 60 * 1000;
  console.log('Update threshold:', formatLocalUTCStyle(threshold));

  const oldestUpdateTime = await getOldestUpdatedSatelliteFiltered(satelliteIds);
  const shouldUpdate = oldestUpdateTime !== null && oldestUpdateTime < threshold;

  console.log(
    'Oldest satellite timestamp:',
    oldestUpdateTime !== null ? formatLocalUTCStyle(oldestUpdateTime) : "Doesn't Exist",
    '| Should update?',
    shouldUpdate
  );

  if (shouldUpdate) {
    console.log('Fetching and storing satellites...');
    const stored = await fetchAndStoreSatellitesById(satelliteIds);
    console.log(
      `Inserted: ${stored.inserted} | Updated: ${stored.updated} | Total in DB: ${stored.total}`
    );

    return {
      didUpdate: true,
      inserted: stored.inserted - stored.updated,
      updated: stored.updated,
      total: stored.total,
      lastUpdated: Date.now(),
    };
  } else {
    console.log('No satellites need updating');
    return {
      didUpdate: false,
      inserted: 0,
      updated: 0,
      total: satelliteIds.length,
      lastUpdated: oldestUpdateTime ?? undefined,
    };
  }
}
