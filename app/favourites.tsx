import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import FavouriteButton from "@/components/FavouriteButton";
import {
  getAllFavouriteSatelliteIds,
  getAllFavouriteSatellites,
  toggleFavouriteSatellite
} from "@/services/favouriteSatellites";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, {useCallback, useEffect, useRef, useState} from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {refreshFavouritePasses} from "@/hooks/useAppBackgroundUpdater";

interface favouriteSatellite {
  noradId: number;
  name: string;
}


export default function FavouritesPage() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [favouriteIds, setFavouriteIds] = useState<Set<number>>(new Set());
  const [favouriteSatellites, setFavouriteSatellites] = useState<favouriteSatellite[]>([]);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout>|null>(null);

  useFocusEffect(
      useCallback(() => {
          setLoading(true);
          const sats = getAllFavouriteSatellites(db);
          setFavouriteSatellites( sats );
          setFavouriteIds(getAllFavouriteSatelliteIds(db));
          setLoading(false)
      },[])
  );
  useEffect(() => {
      console.log(favouriteIds)
  },[favouriteIds])

  async function toggleFavourite(noradId: number){
      await toggleFavouriteSatellite(noradId, db);
      setFavouriteIds(getAllFavouriteSatelliteIds(db));
      // 3. Check if the timer is already set (to avoid duplicate calls)
      if (timerRef.current) {
        clearTimeout(timerRef.current); // Clear previous timer if still pending
      }

      // 4. Set a new timer to refresh favourite passes after 1 second
      timerRef.current = setTimeout(async () => {
        await refreshFavouritePasses(db);  // This will only run 1 second after the last toggle
        timerRef.current = null;
      }, 3000);  // Delay of 1 second
    }



  const navigateToDetails = useCallback(
    (sat: favouriteSatellite) => {
      const satId = sat.noradId;
      if (!satId) return;
      router.push({ pathname: '/satelliteDetails', params: { id: String(satId) } });
    },
    [router]
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="star-outline" size={64} color="#666" />
      <Text style={styles.emptyTitle}>No Favourites Yet</Text>
      <Text style={styles.emptySubtitle}>
        Star satellites from the catalogue to add them to your Favourites
      </Text>
    </View>
  );

  const renderItem = useCallback(({ item }: { item: favouriteSatellite }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigateToDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.itemHeader}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.noradId}>Norad ID: {item.noradId}</Text>
      </View>
      <View style={styles.itemBody}>
        <FavouriteButton
            noradCatId={item.noradId}
            isFavourite={favouriteIds.has(item.noradId)}
            onToggle={toggleFavourite}
            style = {{ marginLeft: "auto" }}
        >
        </FavouriteButton>
      </View>
    </TouchableOpacity>
  ), [navigateToDetails, favouriteIds]);

const renderFooter = () => (
  <View style={styles.footer}>
    <Text style={styles.footerText}>
      End of Favourites — you can add more from the Catalogue!
    </Text>
  </View>
);

  //   if (loading) {
  //     return (
  //       <View style={styles.loadingContainer}>
  //         <ActivityIndicator size="large" color="#007AFF" />
  //         <Text style={styles.loadingText}>Loading favourites...</Text>
  //       </View>
  //     );
  //   }

  return (
    <View style={styles.container}>
      {/* back button taken from satelliteDetails */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: "absolute",
          top: 50,
          left: 16,
          zIndex: 10,
          backgroundColor: "#202a3c",
          borderRadius: 8,
          paddingVertical: 8,
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: "#8994b6ff",
          shadowColor: "#000",
          shadowOpacity: 0.5,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Text style={{ color: "#bfc8e6", fontWeight: "600", fontSize: 16 }}>
          ← Back
        </Text>
      </TouchableOpacity>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favourites</Text>
        {/* <Text style={styles.headerSubtitle}> */}
        {/* {satellites.length} satellite{satellites.length !== 1 ? "s" : ""} */}
        {/* </Text> */}
      </View>

      <FlatList
          data={favouriteSatellites}
          keyExtractor={(item) => item.noradId.toString()}
          renderItem={renderItem}
          ListEmptyComponent={renderEmptyState}
          ListFooterComponent={favouriteSatellites.length > 0 ? renderFooter : null}
          contentContainerStyle={
            favouriteSatellites.length === 0
              ? styles.emptyContentContainer
              : styles.contentContainer
          }
          showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18213B',
    paddingTop: 50,
  },

  // ===== Header =====
  header: {
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#f0efec',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#BFC5D6',
  },

  // ===== Content =====
  contentContainer: {
    paddingBottom: 40,
  },
  emptyContentContainer: {
    flexGrow: 1,
  },

  // ===== Empty State =====
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f0efec',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },

  // ===== List Items =====
  item: {
    padding: 14,
    backgroundColor: '#1B263B',
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
    color: '#f0efec',
  },
  noradId: {
    fontSize: 12,
    color: '#aab6da',
    fontWeight: '500',
  },
  favouriteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 15,
    paddingVertical: 4,
  },

  itemDetails: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },

  // ===== Footer =====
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
    color: '#BFC5D6',
    marginLeft: 8,
  },
});

