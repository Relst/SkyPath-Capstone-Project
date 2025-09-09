export const enum REFRESH {
  ALL= "ALL",
  SPECIFIC = "SPECIFIC"
}

export const SETTINGS_OPTIONS = {   // can only be "ALL" or "Specific"
  REFRESH_METHOD: [REFRESH.ALL, REFRESH.SPECIFIC] as const,           // same
  TIME_TO_UPDATE: { min: 0, max: 72 } ,                   // 0..72 hours (3*24)
  DAYS_TO_LOOK_AHEAD: { min: 1, max: 10 },                 // 1..10 days
  LOCATION: {                                          // latitude, longitude, altitude can be any number
    LONGITUDE: { min: -180, max: 180 },
    LATITUDE: { min: -90, max: 90 },
    ALTITUDE: { min: 0, max: 100000 }
  },
  API_URL : 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle',
};

// Define default values
export const DEFAULT_USER_SETTINGS: USER_SETTINGS = {
  REFRESH_METHOD: REFRESH.ALL,        // enum value, not string
  TIME_TO_UPDATE: 0,                 // a number within min/max
  DAYS_TO_LOOK_AHEAD: 1,              // a number within min/max
  LOCATION: {
    LONGITUDE: 174.7645,
    LATITUDE: -36.8509,
    ALTITUDE: 26,
  },
  API_URL: SETTINGS_OPTIONS.API_URL,  // readonly string
};


// Type for user settings
export type USER_SETTINGS = {
  REFRESH_METHOD: typeof SETTINGS_OPTIONS.REFRESH_METHOD[number];
  TIME_TO_UPDATE: number;       // validated against SETTINGS_OPTIONS.TimeToUpdate
  DAYS_TO_LOOK_AHEAD: number;    // validated against SETTINGS_OPTIONS.DaysToLookAhead
  LOCATION: {
    LONGITUDE: number;
    LATITUDE: number;
    ALTITUDE: number;
  };
  readonly API_URL: string;   // fixed, cannot be changed
};


// Validates we have correct values for settings if not reset to defaults
export function validateSettings(settings: USER_SETTINGS): boolean {
  if (!SETTINGS_OPTIONS.REFRESH_METHOD.includes(settings.REFRESH_METHOD)) return false;

  if (settings.TIME_TO_UPDATE < SETTINGS_OPTIONS.TIME_TO_UPDATE.min ||
      settings.TIME_TO_UPDATE > SETTINGS_OPTIONS.TIME_TO_UPDATE.max) return false;

  if (settings.DAYS_TO_LOOK_AHEAD < SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min ||
      settings.DAYS_TO_LOOK_AHEAD > SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max) return false;

  const loc = settings.LOCATION;
  if (loc.LATITUDE < SETTINGS_OPTIONS.LOCATION.LATITUDE.min || loc.LATITUDE > SETTINGS_OPTIONS.LOCATION.LATITUDE.max) return false;
  if (loc.LONGITUDE < SETTINGS_OPTIONS.LOCATION.LONGITUDE.min || loc.LONGITUDE > SETTINGS_OPTIONS.LOCATION.LONGITUDE.max) return false;
  if (loc.ALTITUDE < SETTINGS_OPTIONS.LOCATION.ALTITUDE.min || loc.ALTITUDE > SETTINGS_OPTIONS.LOCATION.ALTITUDE.max) return false;

  return true;
}

export type LOCATION = {
  LONGITUDE: number;
  LATITUDE: number;
  ALTITUDE: number;
}
