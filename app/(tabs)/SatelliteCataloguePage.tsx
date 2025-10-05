import AdvancedSearchDropdown, { SearchFilters } from '@/components/AdvancedSearchDropdown';
import { useDrizzleDB } from '@/DB/Drizzle-Provider';
import { SatelliteCatalogue } from '@/DB/schema';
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
import { lazyLoadFromDatabase } from "@/DB/DatabaseQuery";

interface CatalogueSatellites {
  opsStatus?: string;
  orbitType? : string
  orbitCenter?: string;
  dataStatusCode?: string;
  launchSite?: string;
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

  // ADVANCED SEARCH STATES
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({});

  // TEMPORARY NORAD ID MODAL
  const [showNoradIdSearch, setShowNoradIdSearch] = useState(false);
  const [noradIDs, setNoradIDs] = useState("");

  // Refs
  const debounceTimerRef = useRef<NodeJS.Timeout>();
  const isMountedRef = useRef(true);
  const isInitialLoadRef = useRef(true);

  const db = useDrizzleDB();
  const router = useRouter();

  // Debounce search query
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setDebouncedQuery(searchQuery);
    }, 100);
    return () => clearTimeout(debounceTimerRef.current);
  }, [searchQuery]);

  // Load satellites function
  const loadSatellites = useCallback(
    async (
      pageIndex: number,
      append: boolean = false,
      query: string,
      filters: SearchFilters
    ) => {
      if (!isMountedRef.current) return;

      try {
        if (!append) setLoading(true);
        else setLoadingMore(true);
        setError(null);

        const searchObj = query ? { searchText: query } : undefined;

        const baseColumns: Record<string, any> = {
          id: SatelliteCatalogue.id,
          noradCatId: SatelliteCatalogue.noradCatId,
          objectName: SatelliteCatalogue.objectName,
          objectType: SatelliteCatalogue.objectType,
          owner: SatelliteCatalogue.owner,
        };

        // Dynamically add columns from active filters
        const activeFilterColumns = Object.entries(searchFilters)
          .filter(([_, val]) => val !== undefined && val !== '') // only active filters
          .reduce((acc, [key]) => {
            // Only add if the column exists in SatelliteCatalogue
            if (key in SatelliteCatalogue) {
              acc[key] = (SatelliteCatalogue as any)[key];
            }
            return acc;
          }, {} as Record<string, any>);

        const columnsToSelect = { ...baseColumns, ...activeFilterColumns };

        const result = await lazyLoadFromDatabase(
          db as any,
          SatelliteCatalogue,
          columnsToSelect,
          { pageSize: PAGE_SIZE, currentPage: pageIndex },
          searchObj,
          filters || undefined,
        );

        if (!isMountedRef.current) return;

        const data = Array.isArray(result.data) ? result.data : [];

        setSatellites((prev) => (append ? [...prev, ...data] : data));
        setHasMore(result.hasMore);
        setCurrentPage(result.currentPage);
      } catch (err) {
        console.error('Error loading satellites:', err);
        if (isMountedRef.current) setError('Failed to load satellites');
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [db]
  );

  // Initial load on focus
  useFocusEffect(
    useCallback(() => {
      isMountedRef.current = true;
      loadSatellites(0, false, debouncedQuery, searchFilters);
      return () => {
        isMountedRef.current = false;
      };
    }, [debouncedQuery, searchFilters])
  );

  // Reload on search or filter change
  useEffect(() => {
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }
    loadSatellites(0, false, debouncedQuery, searchFilters);
  }, [debouncedQuery, searchFilters]);

  // Clear search
  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // Navigate to satellite details
  const navigateToDetails = useCallback(
    (sat: CatalogueSatellites) => {
      const satId = sat.noradCatId;
      if (!satId) return;
      router.push({ pathname: '/satelliteDetails', params: { id: String(satId) } });
    },
    [router]
  );

  // Pagination
  const handleEndReached = useCallback(() => {
    if (!loadingMore && hasMore && !loading) {
      loadSatellites(currentPage + 1, true, debouncedQuery, searchFilters);
    }
  }, [currentPage, loading, loadingMore, hasMore, debouncedQuery, searchFilters]);

  // Render item
  const renderItem = useCallback(
  ({ item }: { item: CatalogueSatellites }) => {
    // Check if any filters are active
    const activeFilters = Object.entries(searchFilters).filter(
      ([, value]) => value !== undefined && value !== ''
    );

    // Default fields if no filters are active
    const displayFields =
      activeFilters.length > 0
        ? activeFilters.map(([key]) => {
            let fieldValue: string | null = null;

            switch (key) {
              case 'owner':
                fieldValue = item.owner ?? 'Unknown';
                break;
              case 'objectType':
                fieldValue = item.objectType;
                break;
              case 'launchSite':
                fieldValue = item.launchSite ?? 'Unknown';
                break;
              case 'opsStatus':
                fieldValue = (item).opsStatus ?? 'Unknown';
                break;
              case 'orbitCenter':
                fieldValue = (item).orbitCenter ?? 'Unknown';
                break;
              case 'orbitType':
                fieldValue = (item).orbitType ?? 'Unknown';
                break;
              case 'dataStatusCode':
                fieldValue = (item).dataStatusCode ?? 'Unknown';
                break;
              default:
                fieldValue = (item)[key] ?? 'Unknown';
            }

            return { label: key, value: fieldValue };
          })
        : [
            { label: 'Type', value: item.objectType },
            { label: 'Owner', value: item.owner ?? 'Unknown' },
          ];

    return (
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

        {displayFields.map((field) => (
          <Text key={field.label} style={styles.payloadType}>
            {field.label}: {field.value}
          </Text>
        ))}
      </TouchableOpacity>
    );
  },
  [navigateToDetails, searchFilters]
);


  const keyExtractor = useCallback(
    (item: CatalogueSatellites) => `${item.noradCatId}-${item.objectName}`,
    []
  );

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
            : 'No satellite data available'}
        </Text>
      </View>
    );
  };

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
            Add by NORAD IDs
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
        onApplyFilters={async () => {await loadSatellites(0, false, debouncedQuery, searchFilters)}}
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