import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, FlatList, TouchableOpacity, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { queryAndSaveSatellites } from '../..//services/ApiQuery';

export default function SatelliteList() {
  const [satellites, setSatellites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadSatellites = async () => {
    setLoading(true);
    try {
      const keys = await AsyncStorage.getAllKeys();
      const satKeys = keys.filter(k => k.startsWith('satellite:'));
      const satData = await AsyncStorage.multiGet(satKeys);
      const sats = satData.map(([_, value]) => value ? JSON.parse(value) : null)
          .filter(sat => sat !== null);

      setSatellites(sats);
    } catch (err) {
      console.error('Error loading satellites:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSatellites();
  }, []);

  const clearAndRefresh = async () => {
    setRefreshing(true);
    try {
      const keys = await AsyncStorage.getAllKeys();
      const satKeys = keys.filter(k => k.startsWith('satellite:'));
      await AsyncStorage.multiRemove(satKeys);
      console.log('Cleared all satellite data.');
      await queryAndSaveSatellites(); // re-fetch and save
      await loadSatellites(); // reload into state
    } catch (err) {
      console.error('Error clearing and refreshing satellites:', err);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading || refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (satellites.length === 0) {
    return (
      <View style={styles.center}>
        <Text>No satellites found</Text>
        <Button title="Refresh Satellites" onPress={clearAndRefresh} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button title="Clear & Refresh Satellites" onPress={clearAndRefresh} />
      <Text style={styles.header}>🛰 Satellites</Text>
      <FlatList
        data={satellites}
        keyExtractor={(item) => item.id || item.name}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => router.push(`/satelliteDetails?id=${item.id}`)}
          >
            <Text style={styles.name}>{item.name}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
    backgroundColor: '#f9f9f9',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  item: {
    padding: 16,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },
  name: {
    fontSize: 16,
  },
});
