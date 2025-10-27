import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { CountdownTimer } from "@/components/CountdownTimer";
import PassViewer from "@/components/PassViewer";
import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { FavouriteSatellitePasses, Satellites } from "@/DB/schema";
import { recomputeAllPasses } from "@/hooks/useAppBackgroundUpdater";
import { useNextPasses } from "@/hooks/useNextPass";
import { getAllFavouriteSatellites } from "@/services/favouriteSatellites";
import { getSettings } from "@/services/settingServices";
import { useBackgroundStore } from "@/stores/backgroundStores";
import { USER_SETTINGS } from "@/types/Settings";
import { asc, eq } from "drizzle-orm";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";



async function getBaseSatellites(db : ExpoSQLiteDrizzleDB){
  console.log("reran")
  return await getAllFavouriteSatellites(db);
}

async function getSavedPasses(db: any) {
  return db.select({
      id: FavouriteSatellitePasses.noradId,
      satelliteName: Satellites.name,
      aos0 : FavouriteSatellitePasses.aos0,
      los0 : FavouriteSatellitePasses.los0,
      maxElevation: FavouriteSatellitePasses.maxElevation,
  })
  .from(FavouriteSatellitePasses)
  .innerJoin(Satellites, eq(FavouriteSatellitePasses.noradId, Satellites.noradId))
  .limit(11)//Limit so we only get 11 and don't overload the system
  .orderBy(asc(FavouriteSatellitePasses.aos0))
  .all() ?? [];
}


function getTimeTillNextHour() {
  const now = new Date();
  const nextHour = new Date(now);
  nextHour.setMinutes(0, 0, 0); // reset to start of current hour
  nextHour.setHours(nextHour.getHours() + 1); // go to next hour
  return toString(nextHour.getTime() - now.getTime()); // milliseconds left
}

const passData = [
  {
    name: "ISS (ZARYA)",
    noradID: "25544",
    time: "in 53 mins",
  },
  {
    name: "GEOFF12",
    noradId: "25544",
    time: "in 53 mins",
  }
]

const toString = (date: number) => {
  const currentTime = new Date(date);
  return { minutes: currentTime.getMinutes(), seconds: currentTime.getSeconds() };
};

interface SavedPassType {
  id: number;
  satelliteName: string;
  aos: string; // ISO string AOS
  los: string; // ISO string LOS
  aos0: string;
  los0: string;
  maxElevation: number;
}




export default function HomeScreen() {
  const router = useRouter();
  const [satellites, setSatellites] = useState<{ name: string; noradId: number; }[]>([])
  const db = useDrizzleDB();
  const isRefreshingPasses = useBackgroundStore((state) => state.isRefreshingPasses);
  const isRefreshingSatellites = useBackgroundStore(state => state.isRefreshingSatellites);

  // Discover info
  const [modalVisible, setModalVisible] = useState(false);
  const [modalInfo, setModalInfo] = useState({ title: "", body: "" });
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [currentSettings, setCurrentSettings] = useState<USER_SETTINGS | null>( null);

  // Sample saved passes (replace with real data when available)
  const [savedPasses, setSavedPasses] = useState<SavedPassType[]>([]);

  const { nextPasses, isLoading, hasAnyPasses, loadingCount, totalCount } = useNextPasses({
    satellites,
    db,
    currentSettings,
    setName,
    setShowModal,
  });
  const [currentTime, setCurrentTime] = useState(new Date());

  const refreshSavedPassesAndDisplayedPasses = async ()=>{
    setName('Refreshing Saved Passes')
    setShowModal(true);
    await recomputeAllPasses(db);
    const settings = await getSettings();
    setCurrentSettings(settings);
  }



  // Helper formatters for the saved passes list
  const formatPassTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
    } catch {
      return iso;
    }
  };




  const navigateToDetails = useCallback(
    (sat: typeof satellites[0]) => {
      const satId = sat.noradId;
      if (!satId) return;
      router.push({ pathname: '/satelliteDetails', params: { id: String(satId) } });
    },
    [router]
  );

   const navigateToDetailsToSpecificPass = useCallback(
    (pass: typeof nextPasses[0] | typeof savedPasses[0]) => {
      const satId = pass.id;
      const aos = pass.aos0;
      const los = pass.los0;
      if (!satId || !aos || !los) return;
      router.push({
        pathname: '/satelliteDetails',
        params: {
          id: satId,
          passAos: aos,
          passLos: los
        }
      });
    },
    [router]
  );


  useFocusEffect(useCallback(() => {
    const fetchSatellites = async () => {
      const sats = await getBaseSatellites(db);
      setSatellites(sats);
      console.log("RAN");
    }

    const fetchPasses = async () => {
      console.log("Fetching Passes")
      const passes = await getSavedPasses(db);
      setSavedPasses(passes);
    }
    const fetchSettings = async() => {
      const settings = await getSettings();
      setCurrentSettings(prev => {
        if (JSON.stringify(prev) === JSON.stringify(settings)) {
          return prev;
        }
        return settings;
      });
    }


    fetchSatellites();
    fetchPasses();
    fetchSettings();
    // optional cleanup
    return () => {
      console.log("HomeScreen lost focus")

    };
    }, [])
  );


  useEffect(() => {
    if (!isRefreshingPasses) {
      const timer = setTimeout(() => {
        const fetchPasses = async () => {
          console.log("Fetching Passes (refresh complete)")
          const passes = await getSavedPasses(db);
          setSavedPasses(passes);
        }
        fetchPasses();
      }, 500); // Wait 500ms before fetching

      return () => clearTimeout(timer);
    }
  }, [isRefreshingPasses]);

  useEffect(() => {
    if (!isRefreshingSatellites) {
      const timer = setTimeout(() => {
        const fetchSatellites = async () => {
          console.log("Fetching Satellites (refresh complete)")
          const sats = await getBaseSatellites(db);
          setSatellites(sats);
        }
        fetchSatellites();
      }, 500); // Wait 500ms before fetching

      return () => clearTimeout(timer);
    }
  }, [isRefreshingSatellites]);

  return (
    <View style={styles.container}>
      <RefreshApplicationModal visible={showModal} message={name} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <Image source={require('../../assets/images/skypath-logo-transparent.png')} style={styles.logo} />
        <Text style={styles.title}>SkyPath</Text>
      </View>

      {/* Quota Display */}
      {/* {isLoading ? (
        <ActivityIndicator color="white" />
      ) : (
        <View style={styles.quotaRow}>
          <Text style={styles.quotaText}>
            Singular Refreshes Left: {singularRemaining}
          </Text>
          <Text style={styles.quotaText}>
            Bulk Refreshes Left: {bulkRemaining}
          </Text>
          <Text style={styles.quotaText}>
            Time Till Refresh Reset : {time.minutes} minutes and {time.seconds} seconds
          </Text>
        </View>
      )} */}

      {/* Search Bar */}
      {/*}
      < View style={styles.searchRow} >
        <Ionicons
          name="search"
          size={20}
          color="#AAA"
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search favourite satellites"
          placeholderTextColor="#AAA"
        />
        <Ionicons name="mic" size={20} color="#AAA" style={{ marginLeft: 8 }} />
      < View > */}

      {/* Satellites section */}
      <View style={styles.satellitesList}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Favourites</Text>
          <TouchableOpacity onPress={() => router.push("/favourites")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
        contentContainerStyle={styles.satelliteRowContent}>
          {satellites.map((sat, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.savedPassBox}
            onPress={() => navigateToDetails(sat)}
          >
            <View style={styles.savedPassIcon}>
              <Text style={styles.savedPassIconText}>{sat.name.charAt(0)}</Text>
            </View>

            <Text style={styles.savedPassTitle} numberOfLines={1} ellipsizeMode="tail">{sat.name}</Text>

            <View style={styles.savedPassMetaRow}>
              <Text style={styles.savedPassTime}>Norad ID: {sat.noradId}</Text>
            </View>
            <Text style={styles.savedPassSubtitle}>Tap for details...</Text>
          </TouchableOpacity>
        ))}
        </ScrollView>
      </View>

      {/* Divider line*/}
      <View style={styles.divider} />

      <View style={styles.watchlistContainer}>
        <View style={styles.sectionRow}>
        <View style={styles.titleWithIndicator}>
          <Text style={styles.sectionTitle}>Upcoming Passes</Text>
          {isRefreshingPasses && (
            <ActivityIndicator size="small" color="#fff" style={styles.indicator} />
          )}
        </View>
        <TouchableOpacity onPress={() => router.push("/SavedPasses")}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      </View>

        {/* Horizontal scroll of saved passes (similar to Favourites) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
          contentContainerStyle={styles.satelliteRowContent} removeClippedSubviews={true}>
          {savedPasses.slice(0,10).map((pass) => (
            <TouchableOpacity
              key={pass.id + "-" + pass.aos0}
              style={styles.savedPassBox}
              onPress={() => {
                navigateToDetailsToSpecificPass(pass);
              }}
            >
              <View style={styles.savedPassIcon}>
                <Text style={styles.savedPassIconText}>{pass.satelliteName.charAt(0)}</Text>
              </View>

              <Text style={styles.savedPassTitle} numberOfLines={1} ellipsizeMode="tail">{pass.satelliteName}</Text>

              <View style={styles.savedPassMetaRow}>
                <Text style={styles.savedPassCountdown}>
                  <CountdownTimer aos={pass.aos0} los={pass.los0}/>
                </Text>
                <Text style={styles.savedPassTime}>AOS {formatPassTime(pass.aos0)}</Text>
                <Text style={styles.savedPassTime}>LOS {formatPassTime(pass.los0)}</Text>
                <Text style={styles.savedPassTime}>Max elev {pass.maxElevation.toFixed(2)}°</Text>
              </View>

              
            </TouchableOpacity>
          ))}
          {savedPasses.length > 10 && (
            <TouchableOpacity
              onPress={() => router.push("/SavedPasses")}
              style={[styles.savedPassBox, { justifyContent: "center", alignItems: "center" }]}
            >
              <Text style={{ textAlign: "center" , color: "#fff"}}>{`See All Passes`}</Text>
            </TouchableOpacity>
          )}
          </ScrollView>

        </View>
        <PassViewer nextPasses={nextPasses}
                    navigateToDetailsToSpecificPass={navigateToDetailsToSpecificPass}
                    />

        <View style={styles.recalculateContainer}>
          <TouchableOpacity 
            style={styles.recalculateButton}

            onPress={async () => {
              await refreshSavedPassesAndDisplayedPasses();
              }
            }
          >
            <Text style={styles.recalculateButtonText}>
              Recalculate Saved & Displayed Passes
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>

  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18213B',
    paddingHorizontal: 2,
    paddingTop: 50,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  logo: {
    width: 34,
    height: 34,
    resizeMode: "contain",
    marginTop: 2,
    left: -2,
  },
  title: {
    color: "#f0efec",
    fontSize: 26,
    fontWeight: "bold",
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: 1,
  },
  quotaRow: {
    marginBottom: 12,
  },
  quotaText: {
    color: "f0efec",
    fontSize: 14,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#232C48",
    borderRadius: 24,
    paddingHorizontal: 14,
    marginBottom: 20,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#fff",

    padding: 5,
  },

  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  seeAll: {
    color: "#fff",
    fontSize: 14,
    opacity: 0.75,
    marginRight: 8, // DEFAULT: 4 - MATT KEANE - change as needed
    marginBottom: 14,
  },

  sectionTitle: {
    color: "#f0efec",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 18,
    paddingHorizontal: 8,
  },
  satellitesList: {
    marginBottom: 10,
  },
  satelliteRow: {
    flexDirection: "row",
    marginBottom: 10,
    marginHorizontal: -20,
  },
  satelliteRowContent: {
    paddingHorizontal: 25,
  },
  satelliteBox: {
    alignItems: "center",
    marginRight: 16,
  },
  satelliteIcon: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: "#8791a8ff",
    marginBottom: 8,
  },
  satelliteName: {
    color: "#f0efec",
    fontSize: 14,
  },
  divider: {
    height: 2,
    backgroundColor: "#56596029",
    marginVertical: 18,
    borderRadius: 2,
  },

   watchlistContainer: {
    marginBottom: 24,
    borderRadius: 18,
  },

  discoverBox: {
    width: 150,
    height: 85,
    borderRadius: 24,
    backgroundColor: "#8791a8ff",
    marginRight: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  discoverText: {
    color: "#f0efec",
    fontSize: 14,
    textAlign: "center",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalBox: {
    width: '100%',
    height: '85%',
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
  modalTitle: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalBody: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: '#3D4259',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  modalButtonText: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 16,
  },
  savedPassBox: {
    width: 170,
    height: 155, // increased from 115 to give more vertical space
    borderRadius: 16,
    backgroundColor: "#232C48",
    marginRight: 16,
    padding: 12,
    justifyContent: "flex-start",
  },
  savedPassIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#8791a8ff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  savedPassIconText: {
    color: "#f0efec",
    fontWeight: "bold",
  },
  savedPassTitle: {
    color: "#f0efec",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },
  savedPassMetaRow: {
    flexDirection: "column",
    justifyContent: "space-between",
  },
  savedPassTime: {
    color: "#bfc8e6",
    fontSize: 12,
  },
  savedPassCountdown: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  savedPassSubtitle: {
    color: "#bfc8e6",
    fontSize: 12,
    marginTop: 10, // slightly increased spacing from meta row
  },
  passCardsContainer: {
    backgroundColor: "#18213B",
    paddingTop: 16,
    paddingBottom: 0,
  },
  cardContainer: {
    backgroundColor: "#232C48",
    borderRadius: 22,
    marginHorizontal: 12,
    marginBottom: 22,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 0,
  },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#bfc8e6",
    marginRight: 14,
  },
  cardHeaderText: {
    flex: 1,
  },
  satTitle: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    marginBottom: 2,
  },
  noradText: {
    color: "#bfc8e6",
    fontSize: 13,
    fontWeight: "400",
  },
  timeText: {
    color: "#bfc8e6",
    fontSize: 13,
    fontWeight: "400",
    marginLeft: 10,
  },
  radarPlaceholder: {
    width: "92%",
    height: 180,
    borderRadius: 18,
    marginTop: 14,
    marginBottom: 12,
    alignSelf: "center",
    backgroundColor: "#3D4259",
    justifyContent: "center",
    alignItems: "center",
  },
  radarPlaceholderText: {
    color: "#bfc8e6",
    fontSize: 16,
    opacity: 0.5,
  },
  // TO FIX
  avatarText: {
  color: "#f0efec",
  fontWeight: "bold",
  fontSize: 14,
  },
  radarContainer: {
    paddingHorizontal: 12,
  },
  passDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  passDetailText: {
    color: "#bfc8e6",
    fontSize: 12,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: "#232C48",
    borderRadius: 22,
    marginHorizontal: 12,
  },
  loadingText: {
    color: "#bfc8e6",
    fontSize: 16,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: "#232C48",
    borderRadius: 22,
    marginHorizontal: 12,
  },
  emptyText: {
    color: "#bfc8e6",
    fontSize: 16,
  },
  titleWithIndicator: {
  flexDirection: 'row',
  alignItems: 'center',
},
indicator: {
  marginLeft: 8,
  marginBottom: 18,
},
  recalculateContainer: {
    paddingHorizontal: 12,
    marginTop: 24,
    marginBottom: 20,
  },
  recalculateButton: {
    backgroundColor: "#FE5F55",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: "center",
  },
  recalculateButtonText: {
    color: "#f0efec",
    fontSize: 16,
    fontWeight: "600",
  },
});