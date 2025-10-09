import { NUMBER_OF_SINGULAR_SATELLITE_REFRESHES } from "@/app/_layout"; // Adjust path if needed
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { SatelliteCatalogue } from "@/DB/schema";
import { useRefreshQuota } from "@/services/ApiQuery";
import { Ionicons } from "@expo/vector-icons";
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
  TextInput,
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
      <View style={styles.searchRow}>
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
      </View>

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
        <Text style={styles.sectionTitle}>Track Satellites</Text>
        <TouchableOpacity onPress={() => router.push("/TrackSatellitesTempPage")}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingTop: 70,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    marginBottom: 18,
    paddingHorizontal: 8,
    marginTop: -20,
  },
  logo: {
    width: 26,
    height: 26,
    resizeMode: "contain",
    marginLeft: -10,
    marginTop: 5,
  },
  title: {
    color: "#f0efec",
    fontSize: 32,
    fontWeight: "bold",
    marginLeft: 5,
    marginBottom: -5,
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
    fontSize: 22,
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

});