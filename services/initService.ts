import { Alert } from "react-native";
import React from "react";
import { loadAsyncItems } from "@/services/utils";
import { ensureDatabase } from "./dbService";
import { getNumberOfSatellites } from "./dbService";
import { refreshSatellitesIfNeeded } from "@/services/satelliteServices";
import { ResultModalType } from "@/app/modals/ResultModal";

export interface InitializationState {
  // App state
  appInitialized: boolean;
  ready: boolean;

  // Query Modal (for empty DB)
  showQueryModal: boolean;

  // Result Modal (for showing results)
  showResultModal: boolean;
  resultModalType: ResultModalType;
  resultModalTitle?: string;
  resultModalMessage: string;
}

type SetStateFn = React.Dispatch<React.SetStateAction<InitializationState>>;

export async function initApp() {
  console.log("Initializing app...");
  await loadAsyncItems().then(() => console.log("Loaded Async Items"));
  await ensureDatabase();
  console.log("Database ensured.");
  return true;
}

export async function bootstrapApp(
  state: InitializationState,
  setState: SetStateFn,
  hasInitialized: React.RefObject<boolean>
) {
  if (hasInitialized.current) return;
  hasInitialized.current = true;

  try {
    const status = await initApp();
    if (!status) return;

    // Check if satellites exist in database
    const count = await getNumberOfSatellites();
    console.log(`Satellites in DB: ${count}`);

    if (count === 0) {
      // No satellites -> show interactive query modal
      setState((prev) => ({
        ...prev,
        appInitialized: status,
        showQueryModal: true,
      }));
    } else {
      // Satellites exist -> check if refresh needed
      const refreshedResult = await refreshSatellitesIfNeeded();

      if (refreshedResult.didUpdate) {
        // Data was refreshed -> show result modal
        setState(prev => ({
          ...prev,
          appInitialized: status,
          ready: true,
          showResultModal: true,
          resultModalType: "boot",
          resultModalTitle: "Welcome Back!",
          resultModalMessage: formatBootRefreshMessage(refreshedResult),
        }));
      } else {
        // No refresh needed -> just mark as ready
        setState(prev => ({
          ...prev,
          appInitialized: status,
          ready: true
        }));
      }
    }
  } catch (error) {
    console.error("App initialization failed:", error);
    Alert.alert(
      "Initialization Error",
      "Failed to initialize the app. Please restart the application.",
      [{ text: "OK" }]
    );
  }
}



// Helper function to format boot refresh messages
function formatBootRefreshMessage(result: {
  inserted: number;
  updated: number;
  total: number;
}) {
  const newSatellites = result.inserted - result.updated;
  // Use Result.inserted as no insertions happen on update
  return `Your satellite data has been automatically updated:\n\n` +
         `🔄 Updated satellites: ${result.inserted}\n` +
         `📊 Total in database: ${result.total}\n\n` +
         `Everything is up to date!`;
}

// Helper function for manual refresh results
export function formatManualRefreshMessage(result: {
  inserted: number;
  updated: number;
  total: number;
  didUpdate: boolean;
}) {
  if (!result.didUpdate) {
    return `All satellite data is already current.\n\n📊 Total satellites: ${result.total}`;
  }

  const newSatellites = result.inserted - result.updated;

  return `Satellite data refresh completed:\n\n` +
         `📡 New satellites: ${newSatellites}\n` +
         `🔄 Updated satellites: ${result.updated}\n` +
         `📊 Total in database: ${result.total}`;
}