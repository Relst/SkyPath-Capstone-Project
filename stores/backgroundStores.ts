import { create } from 'zustand';

interface BackgroundStore {
  isRefreshingPasses: boolean;
  isRefreshingSatellites: boolean;
  setRefreshingPasses: (value: boolean) => void;
  setRefreshingSatellites: (value: boolean) => void;
}

export const useBackgroundStore = create<BackgroundStore>((set) => ({
  isRefreshingPasses: false,
  isRefreshingSatellites: false,
  setRefreshingPasses: (value) => set({ isRefreshingPasses: value }),
  setRefreshingSatellites: (value) => set({ isRefreshingSatellites: value }),
}));