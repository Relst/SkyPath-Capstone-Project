// Settings.ts
// Define types and default settings for user preferences

export const MOBILE_DATA = [
  "Enabled",
  "Disabled",
  "Ask"
] as const;

export const PREDICTION_QUALITY = [
  "Accurate",
  "Balanced",
  "Performance",
  "Fast"
] as const;

// Location modes for user settings
export const LOCATION_MODES = [
  "LiveTracking",
  "LiveTrackingCustomAltitude",
  "CustomLocation"
] as const; // as const to get string literal types 

export const SETTINGS_OPTIONS = {   // can only be "ALL" or "Specific"
  TIME_TO_UPDATE: { min: 1, max: 72 } ,                   // 0..72 hours (3*24)
  DAYS_TO_LOOK_AHEAD: { min: 1, max: 10 },                 // 1..10 days
  MIN_ELEVATION :{min : 6, max : 90},
  LOCATION: {                                          // latitude, longitude, altitude can be any number
    LONGITUDE: { min: -180, max: 180 },
    LATITUDE: { min: -90, max: 90 },
    ALTITUDE: { min: -430, max: 5000000 } // -430 m to 5000 km
  },
  LOCATION_MODE: LOCATION_MODES, // available location modes
  MOBILE_DATA: MOBILE_DATA,
  PREDICTION_QUALITY: PREDICTION_QUALITY,
  API_URL : 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle',

};

// Define default values
export const DEFAULT_USER_SETTINGS: USER_SETTINGS = {
  TIME_TO_UPDATE: 1,                 // a number within min/max
  DAYS_TO_LOOK_AHEAD: 1,              // a number within min/max
  LOCATION_MODE: "CustomLocation",     // LiveTracking | LiveTrackingCustomAltitude | CustomLocation
  MOBILE_DATA: "Ask",                 // Enabled | Disabled | Ask
  PREDICTION_QUALITY: "Balanced",  // Accurate | Balanced | Performance | Fast
  MIN_ELEVATION : 10,
  LOCATION: {
    LONGITUDE: 174.7645,              // default longitude
    LATITUDE: -36.8509,               // default latitude
    ALTITUDE: 26,                     // default altitude
  },
  CUSTOM_ALTITUDE: 26,                // Used for LiveTrackingCustomAltitude
  API_URL: SETTINGS_OPTIONS.API_URL,  // readonly string
};


// Type for user settings
export type USER_SETTINGS = {
  TIME_TO_UPDATE: number;       // validated against SETTINGS_OPTIONS.TimeToUpdate
  DAYS_TO_LOOK_AHEAD: number;  // validated against SETTINGS_OPTIONS.DaysToLookAhead
  MIN_ELEVATION : number;
  LOCATION_MODE: typeof LOCATION_MODES[number]; // LiveTracking | LiveTrackingCustomAltitude | CustomLocation
  MOBILE_DATA: typeof MOBILE_DATA[number]; // Enabled | Disabled | Ask
  PREDICTION_QUALITY: typeof PREDICTION_QUALITY[number]; // Accurate | Balanced | Performance | Fast
  LOCATION: LOCATION;          // longitude, latitude, altitude
  CUSTOM_ALTITUDE?: number;    // Used for LiveTrackingCustomAltitude and CustomLocation
  readonly API_URL: string;    // fixed, cannot be changed
};


// Validates we have correct values for settings if not reset to defaults
export function validateSettings(settings: USER_SETTINGS): boolean {
  const isValidNumber = (value: any, min: number, max: number) => {
    return typeof value === "number" && !isNaN(value) && value >= min && value <= max;
  };

  // TIME_TO_UPDATE
  if (!isValidNumber(settings.TIME_TO_UPDATE, SETTINGS_OPTIONS.TIME_TO_UPDATE.min, SETTINGS_OPTIONS.TIME_TO_UPDATE.max)) {
    console.log(`TIME_TO_UPDATE invalid: ${settings.TIME_TO_UPDATE}`);
    settings.TIME_TO_UPDATE = DEFAULT_USER_SETTINGS.TIME_TO_UPDATE;
  }

  // DAYS_TO_LOOK_AHEAD
  if (!isValidNumber(settings.DAYS_TO_LOOK_AHEAD, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max)) {
    console.log(`DAYS_TO_LOOK_AHEAD invalid: ${settings.DAYS_TO_LOOK_AHEAD}`);
    settings.DAYS_TO_LOOK_AHEAD = DEFAULT_USER_SETTINGS.DAYS_TO_LOOK_AHEAD;
  }

  // LOCATION
  const loc = settings.LOCATION;
  for (const key of ["LATITUDE", "LONGITUDE", "ALTITUDE"] as const) {
    if (!isValidNumber(loc[key], SETTINGS_OPTIONS.LOCATION[key].min, SETTINGS_OPTIONS.LOCATION[key].max)) {
      console.log(`${key} invalid: ${loc[key]}`);
      loc[key] = DEFAULT_USER_SETTINGS.LOCATION[key];
    }
  }

  // LOCATION_MODE
  if (!SETTINGS_OPTIONS.LOCATION_MODE.includes(settings.LOCATION_MODE)) {
    console.log(`LOCATION_MODE invalid: ${settings.LOCATION_MODE}`);
    settings.LOCATION_MODE = DEFAULT_USER_SETTINGS.LOCATION_MODE;
  }

  // MOBILE_DATA
  if (!SETTINGS_OPTIONS.MOBILE_DATA.includes(settings.MOBILE_DATA)) {
    console.log(`MOBILE_DATA invalid: ${settings.MOBILE_DATA}`);
    settings.MOBILE_DATA = DEFAULT_USER_SETTINGS.MOBILE_DATA;
  }

  // PREDICTION_QUALITY
  if (!SETTINGS_OPTIONS.PREDICTION_QUALITY.includes(settings.PREDICTION_QUALITY)) {
    console.log(`PREDICTION_QUALITY invalid: ${settings.PREDICTION_QUALITY}`);
    settings.PREDICTION_QUALITY = DEFAULT_USER_SETTINGS.PREDICTION_QUALITY;
  }

  // MIN_ELEVATION
  if (!isValidNumber(settings.MIN_ELEVATION, SETTINGS_OPTIONS.MIN_ELEVATION.min, SETTINGS_OPTIONS.MIN_ELEVATION.max)) {
    console.log(`MIN_ELEVATION invalid: ${settings.MIN_ELEVATION}`);
    settings.MIN_ELEVATION = DEFAULT_USER_SETTINGS.MIN_ELEVATION;
  }
  return true;
}

export type LOCATION = {
  LONGITUDE: number;
  LATITUDE: number;
  ALTITUDE: number;
}
