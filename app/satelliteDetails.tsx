import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import * as satellite from 'satellite.js';

export default function SatelliteDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [satelliteData, setSatelliteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Example: observer location (Auckland, NZ)
  const OBSERVER_LAT = 36.9060;
  const OBSERVER_LON = 174.7771;
  const OBSERVER_ALT = 0.02; // km

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    async function fetchAndTrackSatellite() {
      const data = await AsyncStorage.getItem(`satellite:${id}`);
      if (!data) {
        setSatelliteData(null);
        setLoading(false);
        return;
      }
      const sat = JSON.parse(data);
      const satrec = satellite.twoline2satrec(sat.line1, sat.line2);

      interval = setInterval(() => {
        const now = new Date();
        const positionAndVelocity = satellite.propagate(satrec, now);
        const gmst = satellite.gstime(now);

        if (!positionAndVelocity ||!positionAndVelocity.position || !positionAndVelocity.velocity) {
          setSatelliteData({ ...sat, error: 'Could not compute position' });
          return;
        }

        const geodetic = satellite.eciToGeodetic(positionAndVelocity.position, gmst);

        setSatelliteData({
          ...sat,
          position: positionAndVelocity.position,
          velocity: positionAndVelocity.velocity,
          latitude: satellite.degreesLat(geodetic.latitude),
          longitude: satellite.degreesLong(geodetic.longitude),
          altitude: geodetic.height, // km
          timestamp: now,
        });
        setLoading(false);
      }, 1000); // update every 1 second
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
        <Text style={styles.value}>{satelliteData.id}</Text>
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