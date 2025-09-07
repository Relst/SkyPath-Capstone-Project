export interface SatelliteRow {
  id: number;             // auto-incremented PK
  noradId: number;        // unique NORAD identifier
  name: string;
  tle1: string;
  tle2: string;
  wishToQuery: number;    // 0 or 1 (boolean flag, but stored as int)
  lastUpdated: number;    // Unix timestamp
}


export interface Satellite{
    noradId: number;        // unique NORAD identifier
    name: string;
    tle1: string;
    tle2: string;
    wishToQuery: number;   // true or false
    lastUpdated: number;    // Unix timestamp
}

export interface SatellitePass {
  aos: string;       // Time satellite rises above min elevation (ISO string)
  los: string;       // Time satellite sets below min elevation (ISO string)
  aos0: string;      // Time satellite crosses horizon (0° elevation) when rising
  los0: string;      // Time satellite crosses horizon (0° elevation) when setting
  maxElevation: number; // Maximum elevation during the pass (degrees)
  maxElevationTime: string; // Time of maximum elevation (ISO string)
  duration: number;  // Duration of the pass in seconds
}


// types/satellite.ts
export interface SatelliteData {
  noradId: number;
  name: string;
  tle1: string;
  tle2: string;
  wishToQuery: boolean;
  lastUpdated: number;

  // Live tracking
  timestamp: Date;
  latitude: number;
  longitude: number;
  altitude: number;
  azimuth: number;
  elevation: number;
  position: number[]; // ECI position
  velocity: number[]; // ECI velocity
}

export type AzmElevPoint = {
  azimuth: number;   // degrees 0-360
  elevation: number; // degrees 0-90
};