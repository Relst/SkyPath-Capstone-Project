import { useEffect, useState } from 'react';
import * as satellite from 'satellite.js';
import { querySatelliteById } from '@/services/dbService';
import {getLocationFromSettings} from "@/services/utils";
import {useDrizzleDB} from "@/DB/Drizzle-Provider";
import {Satellites} from "@/DB/schema";
import {eq} from "drizzle-orm";

export function useSatelliteTracking(noradId: number) {
  const [satelliteData, setSatelliteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const db = useDrizzleDB();

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    async function track() {
      const sat = db
                              .select()
                              .from(Satellites)
                              .where(eq(Satellites.noradId, noradId)).get();
      if (!sat) {
        setSatelliteData({ error: 'Satellite not found' });
        setLoading(false);
        return;
      }

      const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
      let location = await getLocationFromSettings(db);
      const observerLat = location.LATITUDE;
      const observerLon = location.LONGITUDE;
      const observerHeightKm = location.ALTITUDE;

      interval = setInterval(() => {
        const now = new Date();
        const posVel = satellite.propagate(satrec, now);
        const gmst = satellite.gstime(now);

        if (!posVel?.position || !posVel?.velocity) {
          setSatelliteData({ ...sat, error: 'Could not compute position' });
          return;
        }

        const geodetic = satellite.eciToGeodetic(posVel.position, gmst);


        const observerGd = {
          latitude: satellite.degreesToRadians(observerLat),
          longitude: satellite.degreesToRadians(observerLon),
          height: observerHeightKm,
        };
        const lookAngles = satellite.ecfToLookAngles(observerGd, satellite.eciToEcf(posVel.position, gmst));

        setSatelliteData({
          ...sat,
          position: posVel.position,
          velocity: posVel.velocity,
          latitude: satellite.degreesLat(geodetic.latitude),
          longitude: satellite.degreesLong(geodetic.longitude),
          altitude: geodetic.height,
          timestamp: now,
          azimuth: satellite.radiansToDegrees(lookAngles.azimuth),
          elevation: satellite.radiansToDegrees(lookAngles.elevation),
        });

        setLoading(false);
      }, 1000);
    }

    track();
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [noradId]);

  return { satelliteData, loading };
}
