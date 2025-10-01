import AdvancedSearchDropdown, { SearchFilters } from '@/components/AdvancedSearchDropdown';
import { useDrizzleDB } from '@/DB/Drizzle-Provider';
import { SatelliteCatalogue } from '@/DB/schema';
import { like, or } from 'drizzle-orm';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import NoradIDsInputModal from '../modals/NoradIDsInputModal';

interface CatalogueSatellites {
  id?: number;
  noradCatId: string;
  objectName: string;
  objectType: string;
  owner: string | null;
}

const PAGE_SIZE = 50;




export default function SatelliteList() {
  // Main state
  const [satellites, setSatellites] = useState<CatalogueSatellites[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for preserving scroll position when returning from search
  const [preSearchState, setPreSearchState] = useState<{
    satellites: CatalogueSatellites[];
    page: number;
  } | null>(null);

  // ADVANCED SEARCH STATES
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({});

  // Refs
  const debounceTimerRef = useRef<NodeJS.Timeout>();
  const isInitialLoadRef = useRef(true);
  const isMountedRef = useRef(true);

  const db = useDrizzleDB();
  const router = useRouter();


  // Debounce search query - this fixes your input issue
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setDebouncedQuery(searchQuery);
      }
    }, 100);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery]);

  // On focus, reset and load first page
  useFocusEffect(
    useCallback(() => {
      isMountedRef.current = true;
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
        loadSatellites('', 0, false);
      }

      return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      };
    }, [])
  );

  // Load satellites with improved error handling and race condition prevention
  const loadSatellites = useCallback(async (query: string, pageIndex: number, append: boolean = false) => {
    if (!isMountedRef.current) return;

    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      const sats = await db.query.SatelliteCatalogue.findMany({
        columns: { id: true, noradCatId: true, objectName: true, objectType: true, owner: true },
        offset: pageIndex * PAGE_SIZE,
        limit: PAGE_SIZE,
        where: query
          ? or(
              like(SatelliteCatalogue.noradCatId, `%${query}%`),
              like(SatelliteCatalogue.objectName, `%${query}%`),
              like(SatelliteCatalogue.objectType, `%${query}%`),
              like(SatelliteCatalogue.owner, `%${query}%`)
            )
          : undefined,
      });

      if (!isMountedRef.current) return; // Prevent state updates if unmounted

      const normalized = Array.isArray(sats) ? sats : [];

      setSatellites(prev => append ? [...prev, ...normalized] : normalized);
      setHasMore(normalized.length === PAGE_SIZE);
      setCurrentPage(pageIndex);

    } catch (err) {
      console.error('Error loading satellites:', err);
      if (isMountedRef.current) {
        setError('Failed to load satellites');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [db]);

  // Handle search query changes - this replaces your handleSearch function
  useEffect(() => {
    if (isInitialLoadRef.current) {
      return; // Skip initial effect
    }

    if (debouncedQuery === '') {
      // Returning from search - restore previous state if available
      if (preSearchState) {
        setSatellites(preSearchState.satellites);
        setCurrentPage(preSearchState.page);
        setPreSearchState(null);
      } else {
        loadSatellites('', 0, false);
      }
    } else {
      // Starting a search - save current state if not already saved
      if (!preSearchState && satellites.length > 0 && searchQuery !== '') {
        setPreSearchState({
          satellites: [...satellites],
          page: currentPage,
        });
      }
      loadSatellites(debouncedQuery, 0, false);
    }
  }, [debouncedQuery]); // REMOVED loadSatellites from dependencies

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    // debouncedQuery will be updated by useEffect, triggering the restoration logic
  }, []);

  const navigateToDetails = useCallback((sat: CatalogueSatellites) => {
    const satId = sat.noradCatId;
    if (!satId) return;
    router.push({ pathname: '/satelliteDetails', params: { id: String(satId) } });
  }, [router]);

  const handleEndReached = useCallback(() => {
    if (!loadingMore && hasMore && !loading) {
      loadSatellites(debouncedQuery, currentPage + 1, true);
    }
  }, [debouncedQuery, currentPage, loadingMore, hasMore, loading]); // REMOVED loadSatellites

  const renderItem = useCallback(({ item }: { item: CatalogueSatellites }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigateToDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.itemHeader}>
        <Text style={styles.name} numberOfLines={2}>
          {item.objectName}
        </Text>
        <Text style={styles.noradId}>Norad ID: {item.noradCatId}</Text>
      </View>
      <Text style={styles.payloadType}>Type: {item.objectType}</Text>
      <Text style={styles.owner}>Owner: {item.owner ?? 'Unknown'}</Text>
    </TouchableOpacity>
  ), [navigateToDetails]);

  const keyExtractor = useCallback((item: CatalogueSatellites, index: number) =>
    `${item.noradCatId}-${item.objectName}`, []);

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.footerText}>Loading more...</Text>
        </View>
      );
    }

    if (!hasMore && satellites.length > 0) {
      return (
        <View style={styles.footer}>
          <Text style={styles.footerText}>No more satellites to load</Text>
        </View>
      );
    }

    return null;
  };

  const renderEmptyState = () => {
    if (loading) return null;

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>
          {debouncedQuery ? 'No results found' : 'No satellites available'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {debouncedQuery
            ? `No satellites match "${debouncedQuery}"`
            : 'No satellite data available'
          }
        </Text>
      </View>
    );
  };

    // TEMPORARY - Search by Norad ID pop-up interface
  const [showNoradIdSearch, setShowNoradIdSearch] = useState(false);
  const [noradIDs, setNoradIDs] = useState("");

  // ADVANCED SEARCH TOGGLE
  const toggleAdvancedSearch = () => {
    setShowAdvancedSearch((prev) => !prev);
  };

  const handleFiltersChange = useCallback((filters: SearchFilters) => {
    setSearchFilters(filters);
  }, []);

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or NORAD ID"
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* TEMPORARY - Search by Norad ID pop-up interface */}
      {/* <Modal
        visible={showNoradIdSearch}
        animationType="slide"
        onRequestClose={toggleNoradIdSearch}
      >
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Search by NORAD ID</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Enter NORAD ID"
            value={noradIDs}
            onChangeText={setNoradDs}
          />
          <TouchableOpacity onPress={handleNoradIdSearch} style={styles.modalButton}>
            <Text style={styles.modalButtonText}>Search</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleNoradIdSearch} style={styles.modalCloseButton}>
            <Text style={styles.modalCloseButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal> */}

      {/* <View style={{ 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 10,
        }}> */}

      <View style={{ alignSelf: 'center', marginBottom: 10, }}>
        <TouchableOpacity
          onPress={() => setShowNoradIdSearch(true)}
          style={{
            padding: 12,
            backgroundColor: "#007AFF",
            borderRadius: 5,
            marginHorizontal: 80, // temporary
            alignItems: "center",
            minWidth: "50%"
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "bold" }}>
            Search by NORAD ID
          </Text>
        </TouchableOpacity>
      </View>

      <NoradIDsInputModal
        visible={showNoradIdSearch}
        onClose={() => setShowNoradIdSearch(false)}
        // onSubmit={}
      />

      {/* Advanced Search Dropdown */}
      <AdvancedSearchDropdown 
        isOpen={showAdvancedSearch}
        onToggle={toggleAdvancedSearch}
        filters={searchFilters}
        onFiltersChange={handleFiltersChange}
      />
      {/* </View> */}

      {/* Search Status */}
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          {debouncedQuery ? (
            `Searching for: "${debouncedQuery}"`
          ) : (
            'Showing all satellites'
          )}
        </Text>
        <Text style={styles.countText}>
          {satellites.length} satellite{satellites.length !== 1 ? 's' : ''}
          {hasMore && ' (scroll for more)'}
        </Text>
      </View>

      {/* Error State */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Loading State */}
      {loading && satellites.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading satellites...</Text>
        </View>
      ) : (
        /* List */
        <FlatList
          data={satellites}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.8}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={satellites.length === 0 ? styles.emptyContentContainer : styles.contentContainer}
          showsVerticalScrollIndicator={true}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialNumToRender={20}
          windowSize={10}
          removeClippedSubviews={true}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    paddingTop: 50
  },
  searchContainer: {
    flexDirection: 'row',
    margin: 16,
    alignItems: 'center'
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
    padding: 8
  },
  clearButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500'
  },
  statusContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  countText: {
    fontSize: 12,
    color: '#999',
  },
  errorContainer: {
    margin: 16,
    padding: 12,
    backgroundColor: '#fee',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fcc',
  },
  errorText: {
    color: '#c33',
    textAlign: 'center',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 16,
    color: '#666',
  },
  item: {
    padding: 16,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
    color: '#333'
  },
  noradId: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500'
  },
  payloadType: {
    fontSize: 12,
    color: '#666'
  },
  owner: {
    fontSize: 12,
    color: '#666'
  },
  contentContainer: {
    paddingBottom: 40,
  },
  emptyContentContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
});