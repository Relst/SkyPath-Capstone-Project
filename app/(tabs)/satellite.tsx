import React, { useEffect, useState, useCallback } from 'react';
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
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { ensureDatabase, getAllSatellites } from '@/services/dbService';
import { refreshSatellitesIfNeeded } from '@/services/satelliteServices';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DatabaseChangeNotifier } from '@/services/dbService';

interface Satellite {
  id?: string;
  noradId: number;
  name: string;
  lastUpdated?: string;
}

export default function SatelliteList() {
  const [satellites, setSatellites] = useState<Satellite[]>([]);
  const [filteredSats, setFilteredSats] = useState<Satellite[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());

  const router = useRouter();
  const dbNotifier = DatabaseChangeNotifier.getInstance();

  const loadSatellites = async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      await ensureDatabase();
      const sats = await getAllSatellites();
      const normalized = Array.isArray(sats) ? sats : [];

      setSatellites(normalized);
      applySearch(normalized, searchQuery);
      setLastRefreshTime(new Date());

      // Reset the change flag after successful load
      dbNotifier.resetChangeFlag();

    } catch (err) {
      console.error('Error loading satellites from DB:', err);
      setSatellites([]);
      setFilteredSats([]);

      Alert.alert(
        'Error',
        'Failed to load satellites. Please check your connection and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Apply search filter to satellites
  const applySearch = (satsToFilter: Satellite[], query: string) => {
    const lower = query.toLowerCase().trim();
    if (!lower) {
      setFilteredSats(satsToFilter);
      return;
    }

    const filtered = satsToFilter.filter(
      sat =>
        sat.name.toLowerCase().includes(lower) ||
        String(sat.noradId).includes(lower)
    );
    setFilteredSats(filtered);
  };

  // Handle search input
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    applySearch(satellites, query);
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    setFilteredSats(satellites);
  };

  // Refresh satellites from API
  const refreshFromAPI = async () => {
    setRefreshing(true);
    try {
      const queryString = await AsyncStorage.getItem('querySatellites');
      const storedList = JSON.parse(queryString || '[]');
      const querySatellites = storedList.map((s: { id: string }) => parseInt(s.id));

      if (typeof refreshSatellitesIfNeeded === 'function') {
        await refreshSatellitesIfNeeded(querySatellites, true);
      }

      await loadSatellites(true); // Silent reload after API refresh

    } catch (err) {
      console.error('Error refreshing satellites:', err);
      Alert.alert(
        'Refresh Failed',
        'Unable to refresh satellite data. Please try again later.',
        [{ text: 'OK' }]
      );
    } finally {
      setRefreshing(false);
    }
  };

  // Navigate to satellite details
  const navigateToDetails = (satellite: Satellite) => {
    const satId = satellite.noradId ?? satellite.id;
    if (!satId) {
      Alert.alert('Error', 'Invalid satellite data');
      return;
    }

    router.push({
      pathname: '/satelliteDetails',
      params: { id: String(satId) }
    });
  };

  // Check for database changes when component mounts
  useEffect(() => {
    const unsubscribe = dbNotifier.subscribe(() => {
      // Silently reload data when database changes
      loadSatellites(true);
    });

    // Initial load
    loadSatellites();

    return unsubscribe;
  }, []);

  // Check for changes when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (dbNotifier.hasChanged()) {
        loadSatellites(true);
      }
    }, [])
  );

  // Render loading state
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading satellites...</Text>
      </View>
    );
  }

  // Render empty state
  if (satellites.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>No satellites found</Text>
        <Text style={styles.emptySubtitle}>
          Try refreshing to load satellite data
        </Text>
        <Button title="Refresh Satellites" onPress={refreshFromAPI} />
      </View>
    );
  }

  // Render main list
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <Text style={styles.header}>
          🛰 Satellites ({filteredSats.length})
        </Text>
        <Button title="Refresh" onPress={refreshFromAPI} />
      </View>

      {/* Last updated info */}
      <Text style={styles.lastUpdated}>
        Last updated: {lastRefreshTime.toLocaleTimeString()}
      </Text>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or NORAD ID"
          value={searchQuery}
          onChangeText={handleSearch}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search results info */}
      {searchQuery.length > 0 && (
        <Text style={styles.searchResults}>
          {filteredSats.length} result{filteredSats.length !== 1 ? 's' : ''} for "{searchQuery}"
        </Text>
      )}

      {/* Satellite list */}
      <FlatList
        data={filteredSats}
        keyExtractor={(item) => String(item.noradId ?? item.id ?? item.name)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshFromAPI}
            colors={['#007AFF']}
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => navigateToDetails(item)}
            activeOpacity={0.7}
          >
            <View style={styles.itemHeader}>
              <Text style={styles.name} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.noradId}>
                ID: {item.noradId}
              </Text>
            </View>
            <Text style={styles.lastUpdated}>
              Updated: {item.lastUpdated
                ? new Date(item.lastUpdated).toLocaleString()
                : 'Not available'
              }
            </Text>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
  },
  lastUpdated: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    padding: 12,
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#fff',
    fontSize: 16,
  },
  clearButton: {
    marginLeft: 8,
    padding: 8,
  },
  clearButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  searchResults: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  item: {
    padding: 16,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  noradId: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  separator: {
    height: 1,
    backgroundColor: '#eee',
    marginHorizontal: 16,
  },
  listContent: {
    paddingBottom: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
});

// Export the notifier for use in other components
export { DatabaseChangeNotifier };