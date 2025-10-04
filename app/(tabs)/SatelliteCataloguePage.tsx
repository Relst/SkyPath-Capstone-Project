import { useDrizzleDB } from '@/DB/Drizzle-Provider';
import { SatelliteCatalogue } from '@/DB/schema';
import { Ionicons } from "@expo/vector-icons";
import { like, or } from 'drizzle-orm';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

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

  //Filter modal state
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // Refs
  const debounceTimerRef = useRef<NodeJS.Timeout>();
  const isInitialLoadRef = useRef(true);
  const isMountedRef = useRef(true);

  const db = useDrizzleDB();
  const router = useRouter();

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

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

  return (
    <View style={styles.container}>

      <View style={styles.parentContainer}>
        {/*Hamburger bar on the left side*/}
        <TouchableOpacity style={styles.hamburgerButton} >
          <Image source={require('../../assets/images/hamburger-menu-icon.png')} style={styles.hamburgerIcon} />
        </TouchableOpacity>

        {/*Search bar in the middle*/}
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

      {/*Filter Modal*/}
       <Modal
        visible={filterModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/* Empty modal content */}
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>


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
    backgroundColor: '#18213B',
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
  //backgroundColor: "#232C48",
  borderRadius: 24,
  //borderColor: "#f0efec",
  //borderWidth:1,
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
  //backgroundColor: "#232C48",
  //borderRadius: 24,
},
filterIcon: {
  width: 20,
  height: 20,
  resizeMode: "contain",
},
  searchInput: {
    flex: 1,
    padding: 5,
    padding: 5,
    backgroundColor: '#232C48',
    fontSize: 15,
    fontSize: 15,
    color: "#fff",
    textAlign: "left",
    textAlign: "left",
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
    borderRadius: 15,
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
});