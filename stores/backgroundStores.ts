import { create } from "zustand";
import * as Location from "expo-location";

interface BackgroundStore {
  isRefreshingPasses: boolean;
  isRefreshingSatellites: boolean;
  hasMovedSignificantly: boolean;
  locationSubscription: Location.LocationSubscription | null;

  // setters
  setRefreshingPasses: (value: boolean) => void;
  setRefreshingSatellites: (value: boolean) => void;
  setHasMoved: (value: boolean) => void;

  // location watcher
  startWatchingLocation: () => Promise<void>;
  stopWatchingLocation: () => Promise<void>;
}

export const useBackgroundStore = create<BackgroundStore>((set, get) => ({
  isRefreshingPasses: false,
  isRefreshingSatellites: false,
  hasMovedSignificantly: false,
  locationSubscription: null,

  setRefreshingPasses: (value) => set({ isRefreshingPasses: value }),
  setRefreshingSatellites: (value) => set({ isRefreshingSatellites: value }),
  setHasMoved: (value) => set({ hasMovedSignificantly: value }),

  startWatchingLocation: async () => {
    const existing = get().locationSubscription;
    if (existing) {
      await existing.remove();
      set({ locationSubscription: null });
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      console.warn("Permission to access location denied.");
      return;
    }

    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 30000, // at least 30 seconds apart (Android Only)
        distanceInterval: 150, // only when moved >150m
      },
      (loc) => {
        console.log(
          `Significant location change: ${loc.coords.latitude}, ${loc.coords.longitude}`
        );
        set({ hasMovedSignificantly: true });
      }
    );

    set({ locationSubscription: sub });
  },

  stopWatchingLocation: async () => {
    const { locationSubscription } = get();
    if (locationSubscription) {
      locationSubscription.remove();
      console.log("Stopped watching location");
      set({ locationSubscription: null });
    }
  },
}));
