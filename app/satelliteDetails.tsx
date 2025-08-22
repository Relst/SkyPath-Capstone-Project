import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as satellite from 'satellite.js';
import { querySatelliteById } from '@/services/dbService';

export default function SatelliteDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [satelliteData, setSatelliteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    async function fetchAndTrackSatellite() {
      const noradId = parseInt(id, 10);
      if (isNaN(noradId)) {
        setSatelliteData({ error: 'Invalid satellite ID' });
        setLoading(false);
        return;
      }

      try {
        const sat = await querySatelliteById(noradId);
        if (!sat) {
          setSatelliteData({ error: 'Satellite not found in DB' });
          setLoading(false);
          return;
        }

        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);

        interval = setInterval(() => {
          const now = new Date();
          const positionAndVelocity = satellite.propagate(satrec, now);
          const gmst = satellite.gstime(now);

          if (!positionAndVelocity || !positionAndVelocity.position || !positionAndVelocity.velocity) {
            setSatelliteData({ ...sat, error: 'Could not compute position' });
            return;
          }

          const geodetic = satellite.eciToGeodetic(positionAndVelocity.position, gmst);

          const observerGd = {
            latitude: satellite.degreesToRadians(-37.0308),
            longitude: satellite.degreesToRadians(174.9613422),
            height: 0 // Observer's height in km
          }
          const positionEcf = satellite.eciToEcf(positionAndVelocity.position, gmst);
          const lookAngles = satellite.ecfToLookAngles(observerGd, positionEcf)

          setSatelliteData({
            ...sat,
            position: positionAndVelocity.position,
            velocity: positionAndVelocity.velocity,
            latitude: satellite.degreesLat(geodetic.latitude),
            longitude: satellite.degreesLong(geodetic.longitude),
            altitude: geodetic.height, // km
            timestamp: now,
            azimuth: satellite.radiansToDegrees(lookAngles.azimuth),
            elevation : satellite.radiansToDegrees(lookAngles.elevation),
          });

          setLoading(false);
        }, 1000); // update every 1 second
      } catch (err) {
        console.error('Error fetching satellite:', err);
        setSatelliteData({ error: 'Error fetching satellite data' });
        setLoading(false);
      }
    }

    fetchAndTrackSatellite();

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!satelliteData) {
    return (
      <View style={styles.center}>
        <Text>Satellite not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{satelliteData.name}</Text>

      {satelliteData.error && <Text style={styles.error}>{satelliteData.error}</Text>}

      <View style={styles.row}>
        <Text style={styles.label}>Timestamp:</Text>
        <Text style={styles.value}>{satelliteData.timestamp.toLocaleTimeString()}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>NORAD ID:</Text>
        <Text style={styles.value}>{satelliteData.noradId}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Latitude:</Text>
        <Text style={styles.value}>{satelliteData.latitude.toFixed(4)}°</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Longitude:</Text>
        <Text style={styles.value}>{satelliteData.longitude.toFixed(4)}°</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Altitude:</Text>
        <Text style={styles.value}>{satelliteData.altitude.toFixed(2)} km</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Velocity (ECI):</Text>
        <Text style={styles.value}>
          X: {satelliteData.velocity.x.toFixed(2)} km/s, Y: {satelliteData.velocity.y.toFixed(2)} km/s, Z: {satelliteData.velocity.z.toFixed(2)} km/s
        </Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Azimuth:</Text>
        <Text style={styles.value}>{satelliteData.azimuth.toFixed(2)}°</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Elevation:</Text>
        <Text style={styles.value}>{satelliteData.elevation.toFixed(2)}°</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: 16, backgroundColor: '#f9f9f9' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  row: { marginBottom: 12 },
  label: { fontWeight: '600' },
  value: { marginTop: 2 },
  error: { color: 'red', marginBottom: 16, textAlign: 'center' },
});
