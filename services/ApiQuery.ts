import { getApiUrl, getSettings } from "@/services/settingServices";
import * as network from "expo-network";

/**
 * Fetch TLE data from Celestrak
 */
export async function fetchAllSatellites(): Promise<{ name: string, tle1: string, tle2: string, noradId: number }[]> {

  // Check if we can download TLE data over network
  console.log("Checking network conditions for TLE download...");
  const canDownload = await canDownloadTLE("Satellite TLE Data");
  if (!canDownload) {
    console.log("Network conditions do not allow TLE download.");
    return [];
  }

  console.log('Fetching all active satellites from Celestrak...');

  const API_URL = await getApiUrl();

  const response = await fetch(API_URL);

  if (!response.ok){
    Alert.alert("Response Failed from Celestrak", response.statusText);
    return [];
  }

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
 * Fetch TLE data for specific NORAD IDs from Celestrak
 * If there are more than 50 IDs, fetch all satellites and filter locally.
 */
export async function fetchSatellitesById(
  noradIds: number[]
): Promise<{ name: string; tle1: string; tle2: string; noradId: number }[]> {
  // Handle the "too many IDs" case
  if (noradIds.length > 50) {
    console.log(`Too many IDs (${noradIds.length}), fetching all satellites and filtering...`);
    const allSatellites = await fetchAllSatellites(); // Make sure this returns {name, tle1, tle2, noradId}[]
    const filtered = allSatellites.filter(s => noradIds.includes(s.noradId));
    console.log(`Filtered to ${filtered.length} satellites matching requested IDs`);
    return filtered;
  }

  const satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  for (const id of noradIds) {
    try {
      console.log(`Fetching NORAD ID ${id}...`);
      const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${encodeURIComponent(id)}&FORMAT=TLE`;
      const response = await fetch(url);
      const text = await response.text();

      const lines = text
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);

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

export function getNetworkType(): Promise<"WIFI" | "CELLULAR" | "NONE" | "UNKNOWN"> {
  return new Promise((resolve) => {
    network.getNetworkStateAsync().then(state => {
      if (!state.isConnected) {
        resolve("NONE");
      } else if (state.type === "WIFI") {
        resolve("WIFI");
      } else if (state.type === "CELLULAR") {
        resolve("CELLULAR");
      } else {
        resolve("UNKNOWN");
      }
    }).catch(() => resolve("UNKNOWN"));
  });
}

export function canDownloadTLE(name : string = "satellite data"): Promise<boolean> {
  return new Promise(async (resolve) => {
    const settings = await getSettings();
    const networkType = await getNetworkType();
    console.log(`Network type: ${networkType}, Mobile Data Setting: ${settings.MOBILE_DATA}`);
    if (networkType === "NONE") {
      Alert.alert(`Cannot update ${name}: No network connection`);
      resolve(false);
    } else if (networkType === "WIFI") {
      resolve(true);
    } else if (networkType === "CELLULAR") {
      if (settings.MOBILE_DATA === "Enabled") {
        resolve(true);
      } else if (settings.MOBILE_DATA === "Disabled") {
        Alert.alert(`Cannot update ${name}: Mobile data is disabled in settings`);
        resolve(false);
      } else { // Ask
        Alert.alert(
          "Mobile Data Usage",
          `You are on a cellular network. Do you want to download ${name} using mobile data?`,
          [
            { text: "NO", onPress: () => resolve(false), style: "cancel" },
            { text: "YES", onPress: () => resolve(true) }
          ]
        );
      }
    } else { // UNKNOWN
      Alert.alert(`Cannot update ${name}: Unknown network type`,
        "Please check your network connection and settings.",
        [
          { text: "OK", onPress: () => resolve(false) },
          { text: "ATTEMPT ANYWAY", onPress: () => resolve(true) }
        ]

      );
    }
  });
}



// hooks/useRefreshQuota.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";

const STORAGE_KEY = "refresh_state";
const MAX_SINGULAR = 5;
const MAX_BULK = 5;

interface StoredState {
  hourTimestamp: number;
  singularCount: number;
  bulkCount: number;
}

function getCurrentHourTimestamp() {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  return now.getTime();
}

export function useRefreshQuota() {
  const [state, setState] = useState<StoredState | null>(null);

  // Load from AsyncStorage & reset if needed
  useEffect(() => {
    (async () => {
      const currentHour = getCurrentHourTimestamp();
      const json = await AsyncStorage.getItem(STORAGE_KEY);

      let newState: StoredState;
      if (!json) {
        // First launch, initialize
        newState = {
          hourTimestamp: currentHour,
          singularCount: 0,
          bulkCount: 0,
        };
      } else {
        const parsed: StoredState = JSON.parse(json);
        if (parsed.hourTimestamp !== currentHour) {
          parsed.hourTimestamp = currentHour;
          parsed.singularCount = 0;
          parsed.bulkCount = 0;
        }
        newState = parsed;
      }

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      setState(newState);
    })();
  }, []);

  // Function to consume a refresh
  const tryRefresh = useCallback(
    async (type: "singular" | "bulk") => {
      if (!state) return false;

      const max = type === "singular" ? MAX_SINGULAR : MAX_BULK;
      const count = type === "singular" ? state.singularCount : state.bulkCount;

      if (count >= max) return false;

      const updatedState = {
        ...state,
        singularCount:
          type === "singular" ? state.singularCount + 1 : state.singularCount,
        bulkCount: type === "bulk" ? state.bulkCount + 1 : state.bulkCount,
      };

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
      setState(updatedState);
      return true;
    },
    [state]
  );

  return {
    singularRemaining: state ? MAX_SINGULAR - state.singularCount : MAX_SINGULAR,
    bulkRemaining: state ? MAX_BULK - state.bulkCount : MAX_BULK,
    tryRefresh,
    isLoading: state === null,
  };
}
