import React, { createContext, useContext, useState, ReactNode } from "react";

interface SelectedSatellitesContextType {
  selected: string[]; // Changed to string to match noradCatId
  add: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
}

const SelectedSatellitesContext = createContext<SelectedSatellitesContextType | undefined>(undefined);

export const SelectedSatellitesProvider = ({ children }: { children: ReactNode }) => {
  const [selected, setSelected] = useState<string[]>([]);

  const add = (id: string) => setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const remove = (id: string) => setSelected((prev) => prev.filter((x) => x !== id));
  const clear = () => setSelected([]);

  return (
    <SelectedSatellitesContext.Provider value={{
      selected,
      add,
      remove,
      clear,
      count: selected.length
    }}>
      {children}
    </SelectedSatellitesContext.Provider>
  );
};

export const useSelectedSatellites = () => {
  const ctx = useContext(SelectedSatellitesContext);
  if (!ctx) throw new Error("useSelectedSatellites must be used within SelectedSatellitesProvider");
  return ctx;
};