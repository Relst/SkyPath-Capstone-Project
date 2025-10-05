import AdvancedSearchDropdown, { SearchFilters } from '@/components/AdvancedSearchDropdown';
import { useDrizzleDB } from '@/DB/Drizzle-Provider';
import { SatelliteCatalogue } from '@/DB/schema';
import { Ionicons } from "@expo/vector-icons";
import { like, or } from 'drizzle-orm';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Modal,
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

  // Drawer and filter modal state
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // Animation state for drawer
  const drawerAnim = useRef(new Animated.Value(0)).current;

  // Refs
  const debounceTimerRef = useRef<NodeJS.Timeout>();
  const isMountedRef = useRef(true);
  const isInitialLoadRef = useRef(true);

  const db = useDrizzleDB();
  const router = useRouter();

  //Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Debounce search query - this fixes input issue
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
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

  //On focus, reset and load first page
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

  //Load satellites with improved error handling and race condition prevention
  const loadSatellites = useCallback(async (query: string, pageIndex: number, append: boolean = false) => {
    if (!isMountedRef.current) return;
    try {
      if (!append) setLoading(true);
      else setLoadingMore(true);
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

      if (!isMountedRef.current) return;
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

  useEffect(() => {
    if (isInitialLoadRef.current) return;
    if (debouncedQuery === '') {
      if (preSearchState) {
        setSatellites(preSearchState.satellites);
        setCurrentPage(preSearchState.page);
        setPreSearchState(null);
      } else {
        loadSatellites('', 0, false);
      }
    } else {
      if (!preSearchState && satellites.length > 0 && searchQuery !== '') {
        setPreSearchState({
          satellites: [...satellites],
          page: currentPage,
        });
      }
      loadSatellites(debouncedQuery, 0, false);
    }
  }, [debouncedQuery]);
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

  // Drawer animation logic
  const openDrawer = () => {
    setDrawerVisible(true);
    Animated.timing(drawerAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };
  const closeDrawer = () => {
    Animated.timing(drawerAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setDrawerVisible(false));
  };
  const drawerTranslateX = drawerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-350, 0],
  });
  // ADVANCED SEARCH TOGGLE
  const toggleAdvancedSearch = () => {
    setShowAdvancedSearch((prev) => !prev);
  };

  const handleFiltersChange = useCallback((filters: SearchFilters) => {
    setSearchFilters(filters);
  }, []);

  return (
    <View style={styles.container}>

      {/* Drawer Modal */}
      <Modal
        visible={drawerVisible}
        transparent={true}
        animationType="none"
        onRequestClose={closeDrawer}
      >
        <View style={styles.drawerOverlay}>
          {/* Clicks outside to close */}
          <TouchableOpacity style={{flex: 1}} activeOpacity={1} onPress={closeDrawer} />
          {/* Animated Drawer */}
          <Animated.View
            style={[
              styles.drawerBox,
              { transform: [{ translateX: drawerTranslateX }] }
            ]}
          >
            {/* Menubar drawer content */}
            <View style={styles.drawerMenuSection}>
              {/* Watchlist */}
              <TouchableOpacity style={styles.drawerMenuItem} activeOpacity={0.7}>
                <View style={styles.drawerMenuTextBlock}>
                  <Text style={styles.drawerMenuTitle}>Watchlist</Text>
                  <Text style={styles.drawerMenuDesc}>
                    Tracks the satellites you’ve added to your watchlist, providing predicted passes and other relevant details.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={28} color="#fff" style={styles.drawerMenuArrow} />
              </TouchableOpacity>
              {/* Catalogue */}
              <TouchableOpacity style={styles.drawerMenuItem} activeOpacity={0.7}>
                <View style={styles.drawerMenuTextBlock}>
                  <Text style={styles.drawerMenuTitle}>Catalogue</Text>
                  <Text style={styles.drawerMenuDesc}>
                    Catalogue allows you to browse and add satellites from the satellite database to your watchlist.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={28} color="#fff" style={styles.drawerMenuArrow} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>


      {/* Top bar with hamburger, search, filter */}
      <View style={styles.parentContainer}>
        <TouchableOpacity style={styles.hamburgerButton} onPress={openDrawer}>
          <Image source={require('../../assets/images/hamburger-menu-icon.png')} style={styles.hamburgerIcon} />
        </TouchableOpacity>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#AAA"
            style={{ marginRight: 5, marginLeft: 14}}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Name or Norad ID"
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
            autoCorrect={false}
            autoCapitalize="none"
            placeholderTextColor="#AAA"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={() => setFilterModalVisible(true)}>
          <Image source={require('../../assets/images/filter-icon.png')} style={styles.filterIcon} />
        </TouchableOpacity>
      </View>

      {/* Filter Modal */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  parentContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    paddingHorizontal: 8,
  },
  hamburgerButton: {
    marginRight: 10,
    marginLeft: 2,
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
    borderRadius: 24,
  },
  hamburgerIcon: {
    width: 26,
    height: 26,
    resizeMode: "contain",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#232C48",
    borderRadius: 50,
    marginBottom: 10,
    height: 40,
    flex: 1,
    paddingHorizontal: 8,
  },
  filterButton: {
    marginRight: 2,
    marginLeft: 10,
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
  },
  filterIcon: {
    width: 20,
    height: 20,
    resizeMode: "contain",
  },
  searchInput: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#232C48',
    fontSize: 16,
    color: "#fff",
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
    backgroundColor: '#1B263B',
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
    color: '#f0efec'
  },
  noradId: {
    fontSize: 12,
    color: '#f0efec',
    fontWeight: '500'
  },
  payloadType: {
    fontSize: 12,
    color: '#f0efec'
  },
  owner: {
    fontSize: 12,
    color: '#f0efec'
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalBox: {
    width: '100%',
    height: '88%',
    padding: 24,
    backgroundColor: '#232C48',
    borderRadius: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalButton: {
    backgroundColor: '#3D4259',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 20,
  },
  modalButtonText: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 16,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
  },
  drawerBox: {
  width: 350,
  backgroundColor: '#232C48',
  height: '100%',
  paddingHorizontal: 32,
  paddingTop: 54,
  borderTopRightRadius: 40,
  borderBottomRightRadius: 40,
  position: 'absolute',
  left: 0,
  top: 0,
  bottom: 0,
},
drawerMenuSection: {
  flex: 1,
  justifyContent: 'flex-start',
  marginTop: 120,
},
drawerMenuItem: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: 42,
},
drawerMenuTextBlock: {
  flex: 1,
},
drawerMenuTitle: {
  fontSize: 32,
  fontWeight: 'bold',
  color: '#fff',
  marginBottom: 2,
},
drawerMenuDesc: {
  color: '#BFC5D6',
  fontSize: 15,
  marginBottom: 0,
  marginRight: 18,
},
drawerMenuArrow: {
  marginLeft: 10,
},
});