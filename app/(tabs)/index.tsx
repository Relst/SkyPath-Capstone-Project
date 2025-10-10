import { NUMBER_OF_SINGULAR_SATELLITE_REFRESHES } from "@/app/_layout"; // Adjust path if needed
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { SatelliteCatalogue } from "@/DB/schema";
import { useRefreshQuota } from "@/services/ApiQuery";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { like, or } from "drizzle-orm";
import { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Image,
  ImageBackground,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

const discoverItems = [
  {
    name: "info1",
    text: "Homepage",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
    image: require("../../assets/images/homepage-modal-bg.png"),
  },
  {
    name: "info2",
    text: "Catalogue",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    name: "info3",
    text: "Favourites",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
];

function getBaseSatellites(db : ExpoSQLiteDatabase){
  const names = ["CUBEL", "FOX-1A(A0-85)", "ISS (ZARYA)", "QUBE", "SL-16 DEB"];
  console.log("reran")
  return db.select({name: SatelliteCatalogue.objectName, noradId: SatelliteCatalogue.noradCatId})
      .from(SatelliteCatalogue)
      .where(
          or(
          ...names.map(p => like(SatelliteCatalogue.objectName, `%${p}%`))
          )
          ).all();
}



function getTimeTillNextHour() {
  const now = new Date();
  const nextHour = new Date(now);
  nextHour.setMinutes(0, 0, 0); // reset to start of current hour
  nextHour.setHours(nextHour.getHours() + 1); // go to next hour
  return toString(nextHour.getTime() - now.getTime()); // milliseconds left
}

const toString = (date: number) => {
  const currentTime = new Date(date);
  return { minutes: currentTime.getMinutes(), seconds: currentTime.getSeconds() };
};

export default function HomeScreen() {
  const router = useRouter();
  const { singularRemaining, bulkRemaining, isLoading } = useRefreshQuota();
  const [time, setTime] = useState(getTimeTillNextHour());
  const [satellites, setSatellites] = useState<{ name: string; noradId: string; }[]>([])
  
  // Discover info
  const [modalVisible, setModalVisible] = useState(false);
  const [modalInfo, setModalInfo] = useState({ title: "", body: "" });

  // Sample saved passes (replace with real data when available)
  const [savedPasses, setSavedPasses] = useState(
    [
      {
        id: "1",
        satelliteName: "ISS (ZARYA)",
        passTime: new Date(Date.now() + 1000 * 60 * 15).toISOString(), // 15m from now
        maxElevation: 42,
      },
      {
        id: "2",
        satelliteName: "Hubble",
        passTime: new Date(Date.now() + 1000 * 60 * 60 * 2 + 1000 * 60 * 5).toISOString(), // 2h5m
        maxElevation: 18,
      },
      {
        id: "3",
        satelliteName: "Starlink-1070",
        passTime: new Date(Date.now() + 1000 * 60 * 60 * 24 + 1000 * 60 * 30).toISOString(), // 1d30m
        maxElevation: 60,
      },
    ]
  );

  // Helper formatters for the saved passes list
  const formatPassTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
    } catch {
      return iso;
    }
  };

  const formatTimeUntil = (iso: string) => {
    const diff = new Date(iso).getTime() - Date.now();
    if (diff <= 0) return "Passed";
    const mins = Math.floor(diff / (1000 * 60)) % 60;
    const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `${days}d ${hrs}h`;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const navigateToDetails = useCallback(
    (sat: { name : string, noradId : string }) => {
      const satId = parseInt(sat.noradId);
      if (!satId) return;
      router.push({ pathname: '/satelliteDetails', params: { id: String(satId) } });
    },
    [router]
  );

  const db = useDrizzleDB();



  useEffect(() => {
    setSatellites(getBaseSatellites(db));
    (async () => {
      const json = await AsyncStorage.getItem("refresh_state");
      if (json) {
        const state = JSON.parse(json);
        if ((state.singularCount || 0) < NUMBER_OF_SINGULAR_SATELLITE_REFRESHES) {
          state.singularCount = (state.bulkCount || 0) + 1;
          await AsyncStorage.setItem("refresh_state", JSON.stringify(state));
        }
        await AsyncStorage.setItem("refresh_state", JSON.stringify(state));
      }
      console.log(json);
    })();

    const interval = setInterval(() => {
      setTime(getTimeTillNextHour());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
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
          <TouchableOpacity onPress={() => router.push("/FavouritesTempPage")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
        contentContainerStyle={styles.satelliteRowContent}>
          {satellites.map((sat, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.satelliteBox}
            onPress={() => navigateToDetails(sat)}
          >
            <View style={styles.satelliteIcon} />
            <Text style={styles.satelliteName}>{sat.name}</Text>
          </TouchableOpacity>
        ))}
        </ScrollView>
      </View>

      {/* Divider line*/}
      <View style={styles.divider} />

      <View style={styles.watchlistContainer}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Saved Passes</Text>
          <TouchableOpacity onPress={() => router.push("/SavedPasses")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal scroll of saved passes (similar to Favourites) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
          contentContainerStyle={styles.satelliteRowContent}>
          {savedPasses.map((pass) => (
            <TouchableOpacity
              key={pass.id}
              style={styles.savedPassBox}
              onPress={() => {
                /* placeholder: navigate to pass details or open tracker */
              }}
            >
              <View style={styles.savedPassIcon}>
                <Text style={styles.savedPassIconText}>{pass.satelliteName.charAt(0)}</Text>
              </View>

              <Text style={styles.savedPassTitle}>{pass.satelliteName}</Text>

              <View style={styles.savedPassMetaRow}>
                <Text style={styles.savedPassTime}>{formatPassTime(pass.passTime)}</Text>
                <Text style={styles.savedPassCountdown}>{formatTimeUntil(pass.passTime)}</Text>
              </View>

              <Text style={styles.savedPassSubtitle}>Max elev {pass.maxElevation}°</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>


      {/* Divider line*/}
      <View style={styles.divider} />

      {/* Discover section */}
      <Text style={styles.sectionTitle}>Getting Started</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
      contentContainerStyle={styles.satelliteRowContent}>
        {discoverItems.map((item) => (
          <TouchableOpacity
            key={item.name}
            style={styles.discoverBox}
            onPress={() => {
              setModalInfo({ title: item.text, body: item.info });
              setModalVisible(true);
            }}
          >
            <ImageBackground
              source={item.image}
              style={styles.discoverBox}
              imageStyle={{ borderRadius: 24 }}
            >
              <Text style={styles.discoverText}>{item.text}</Text>
            </ImageBackground>
          </TouchableOpacity>

        ))}
      </ScrollView>


      {/* Modal for Discover Info */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{modalInfo.title}</Text>
            <Text style={styles.modalBody}>{modalInfo.body}</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18213B',
    paddingHorizontal: 10,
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
    left: -4,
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
    marginRight: 4,
    marginBottom: 14,
  },

  sectionTitle: {
    color: "#f0efec",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 18,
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
    paddingHorizontal: 20,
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
    height: 150, // increased from 115 to give more vertical space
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
});