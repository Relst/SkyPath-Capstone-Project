import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  Button,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ensureDatabase, getAllSatellites } from '@/services/dbService';
import { refreshSatellitesIfNeeded } from '@/services/satelliteServices';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SatelliteList() {
  const [satellites, setSatellites] = useState<any[]>([]);
  const [filteredSats, setFilteredSats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const loadSatellites = async () => {
    setLoading(true);
    try {
      await ensureDatabase();
      const sats = await getAllSatellites();
      const normalized = Array.isArray(sats) ? sats : [];
      setSatellites(normalized);
      setFilteredSats(normalized);
    } catch (err) {
      console.error('Error loading satellites from DB:', err);
      setSatellites([]);
      setFilteredSats([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSatellites();
  }, []);

  // Refresh satellites from API / DB
  const clearAndRefresh = async () => {
    setRefreshing(true);
    try {
      const queryString = await AsyncStorage.getItem('querySatellites');
      const storedList = JSON.parse(queryString || '[]');
      const querySatellites = storedList.map((s: { id: string }) => parseInt(s.id));
      if (typeof refreshSatellitesIfNeeded === 'function') {
        await refreshSatellitesIfNeeded(querySatellites, true);
      }
      await loadSatellites();
    } catch (err) {
      console.error('Error refreshing satellites:', err);
    } finally {
      setRefreshing(false);
    }
  };

  // Filter satellites as user types
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const lower = query.toLowerCase();
    const filtered = satellites.filter(
      sat =>
        sat.name.toLowerCase().includes(lower) ||
        String(sat.noradId).includes(lower)
    );
    setFilteredSats(filtered);
  };

  if (loading) {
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
      <View style={styles.topBar}>
        <Text style={styles.header}>🛰 Satellites ({filteredSats.length})</Text>
        <Button title="Refresh" onPress={clearAndRefresh} />
      </View>

      {/* Search bar */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search by name or NORAD ID"
        value={searchQuery}
        onChangeText={handleSearch}
      />

      <FlatList
        data={filteredSats}
        keyExtractor={(item) => String(item.noradId ?? item.id ?? item.name)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={clearAndRefresh} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => router.push(`/satelliteDetails?id=${item.noradId ?? item.id}`)}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.small}>Norad Id : {item.noradId}</Text>
            </View>
            <Text style={styles.tiny}>Updated: {item.lastUpdated ? new Date(item.lastUpdated).toLocaleString() : '—'}</Text>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#eee' }} />}
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50, backgroundColor: '#f9f9f9' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, marginBottom: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { fontSize: 20, fontWeight: '700' },
  searchInput: { margin: 8, padding: 8, borderColor: '#ccc', borderWidth: 1, borderRadius: 6, backgroundColor: '#fff' },
  item: { padding: 16, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
  name: { fontSize: 16, fontWeight: '600' },
  small: { fontSize: 12, color: '#555' },
  tiny: { fontSize: 11, color: '#666', marginTop: 6 },
});
