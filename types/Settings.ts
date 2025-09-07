export const SETTINGS_OPTIONS = {   // can only be "ALL" or "Specific"
  RefreshMethod: ["ALL", "Specific"] as const,           // same
  TimeToUpdate: { min: 0, max: 72 } ,                   // 0..72 hours (3*24)
  DaysToLookAhead: { min: 1, max: 10 },                 // 1..10 days
  Location: {                                          // latitude, longitude, altitude can be any number
    longitude: { min: -180, max: 180 },
    latitude: { min: -90, max: 90 },
    altitude: { min: 0, max: 100000 }
  }
};

// Define default values
export const DEFAULT_USER_SETTINGS = {
  RefreshMethod: "ALL",
  TimeToUpdate: 24,
  DaysToLookAhead: 1,
  Location: {
    longitude: 174.7645,
    latitude: -36.8509,
    altitude: 26
  }
} as const;

// Type for user settings
export type USER_SETTINGS = {
  RefreshMethod: typeof SETTINGS_OPTIONS.RefreshMethod[number];
  TimeToUpdate: number;       // should be validated against SETTINGS_OPTIONS.TimeToUpdate
  DaysToLookAhead: number;    // should be validated against SETTINGS_OPTIONS.DaysToLookAhead
  Location: {
    longitude: number;
    latitude: number;
    altitude: number;
  };
};


// Validates we have correct values for settings if not reset to defaults
export function validateSettings(settings: USER_SETTINGS): boolean {
  if (!SETTINGS_OPTIONS.RefreshMethod.includes(settings.RefreshMethod)) return false;
  //console.log("RefreshMethod valid");
  if (settings.TimeToUpdate < SETTINGS_OPTIONS.TimeToUpdate.min || settings.TimeToUpdate > SETTINGS_OPTIONS.TimeToUpdate.max) return false;
  //console.log("TimeToUpdate valid");
  if (settings.DaysToLookAhead < SETTINGS_OPTIONS.DaysToLookAhead.min || settings.DaysToLookAhead > SETTINGS_OPTIONS.DaysToLookAhead.max) return false;
  //console.log("DaysToLookAhead valid");
  const loc = settings.Location;
  if (loc.latitude < SETTINGS_OPTIONS.Location.latitude.min || loc.latitude > SETTINGS_OPTIONS.Location.latitude.max) return false;
  //console.log("Latitude valid");
  if (loc.longitude < SETTINGS_OPTIONS.Location.longitude.min || loc.longitude > SETTINGS_OPTIONS.Location.longitude.max) return false;
  //console.log("Longitude valid");
  if (loc.altitude < SETTINGS_OPTIONS.Location.altitude.min || loc.altitude > SETTINGS_OPTIONS.Location.altitude.max) return false;
  //console.log("Altitude valid");
  return true;
}

export type LOCATION = {
  longitude: number;
  latitude: number;
  altitude: number;
}
