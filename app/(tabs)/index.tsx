import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { useRefreshQuota } from "@/services/ApiQuery";
import { getAllFavouriteSatellites } from "@/services/favouriteSatellites";
import { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {NUMBER_OF_SINGULAR_SATELLITE_REFRESHES} from "@/app/_layout"; // Adjust path if needed
import {ExpoSQLiteDrizzleDB, useDrizzleDB} from "@/DB/Drizzle-Provider";
import {useRefreshQuota} from "@/services/ApiQuery";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import {useFocusEffect, useRouter} from "expo-router";
import {useCallback, useEffect, useState} from "react";
import {Image, ImageBackground, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {getAllFavouriteSatellites} from "@/services/favouriteSatellites";
import {FavouriteSatellitePasses, Satellites} from "@/DB/schema";
import {asc, eq} from "drizzle-orm";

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

async function getBaseSatellites(db : ExpoSQLiteDrizzleDB){
  console.log("reran")
  return await getAllFavouriteSatellites(db);
}

async function getSavedPasses(db: any) {
  return db.select({
      id: FavouriteSatellitePasses.noradId,
      satelliteName: Satellites.name,
      passTime: FavouriteSatellitePasses.aos,
      passEndTime: FavouriteSatellitePasses.los,
      maxElevation: FavouriteSatellitePasses.maxElevation,
  })
  .from(FavouriteSatellitePasses)
  .innerJoin(Satellites, eq(FavouriteSatellitePasses.noradId, Satellites.noradId))
  .orderBy(asc(FavouriteSatellitePasses.aos))
  .all() ?? [];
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

interface SavedPassType {
  id: number;
  satelliteName: string;
  passTime: string; // ISO string AOS
  passEndTime: string; // ISO string LOS
  maxElevation: number;
}

export default function HomeScreen() {
  const router = useRouter();
  const [satellites, setSatellites] = useState<{ name: string; noradId: number; }[]>([])
  
  // Discover info
  const [modalVisible, setModalVisible] = useState(false);
  const [modalInfo, setModalInfo] = useState({ title: "", body: "" });

  // Sample saved passes (replace with real data when available)
  const [savedPasses, setSavedPasses] = useState<SavedPassType[]>([]);


  // Helper formatters for the saved passes list
  const formatPassTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
    } catch {
      return iso;
    }
  };

  const formatTimeUntil = (aosIso: string, losIso: string) => {
    const now = Date.now();
    const aos = new Date(aosIso).getTime();
    const los = new Date(losIso).getTime();

    if (now < aos) {
      // Pass hasn't started yet
      let diff = aos - now;
      const mins = Math.floor(diff / (1000 * 60)) % 60;
      const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      if (days > 0) return `Passing in ${days}d ${hrs}h`;
      if (hrs > 0) return `Passing in ${hrs}h ${mins}m`;
      return `Passing in ${mins}m`;
    } else if (now > los) {
      // Pass has ended
      let diff = now - los;
      const mins = Math.floor(diff / (1000 * 60)) % 60;
      const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      if (days > 0) return `Passed ${days}d ${hrs}h ago`;
      if (hrs > 0) return `Passed ${hrs}h ${mins}m ago`;
      return `Passed ${mins}m ago`;
    } else {
      // Currently passing
      let diff = los - now;
      const mins = Math.floor(diff / (1000 * 60)) % 60;
      const hrs = Math.floor(diff / (1000 * 60 * 60)) % 24;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      if (days > 0) return `Passing now ${days}d ${hrs}h left`;
      if (hrs > 0) return `Passing now ${hrs}h ${mins}m left`;
      return `Passing now ${mins}m left`;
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

  const db = useDrizzleDB();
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

    fetchSatellites();
    fetchPasses();
    const interval = setInterval(fetchPasses, 30 * 1000)

    // optional cleanup
    return () => {
      clearInterval(interval);
      console.log("HomeScreen lost focus")

    };
    }, [])
  );

    //Sattelite Pass Cards Section
    const SatellitePassCards = () => (
    <View style={styles.passCardsContainer}>
      {passData.map((sat) => (
        <View style={styles.cardContainer} key={sat.name}>
          <View style={styles.cardHeader}>
            <View style={styles.avatarCircle} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.satTitle}>{sat.name}</Text>
              <Text style={styles.noradText}>Norad ID: {sat.noradId}</Text>
            </View>
            <Text style={styles.timeText}>{sat.time}</Text>
          </View>
          {/* Radar placeholder box */}
          <View style={styles.radarPlaceholder}>
            <Text style={styles.radarPlaceholderText}>Placeholder</Text>
          </View>
        </View>
      ))}
    </View>
  );


  return (
    <View style={styles.container}>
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
          <Text style={styles.sectionTitle}>Upcoming Passes</Text>
          <TouchableOpacity onPress={() => router.push("/SavedPasses")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal scroll of saved passes (similar to Favourites) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}
          contentContainerStyle={styles.satelliteRowContent}>
          {savedPasses.map((pass) => (
            <TouchableOpacity
              key={pass.id + "-" + pass.passTime}
              style={styles.savedPassBox}
              onPress={() => {
                navigateToDetails({ name: pass.satelliteName, noradId: pass.id});
              }}
            >
              <View style={styles.savedPassIcon}>
                <Text style={styles.savedPassIconText}>{pass.satelliteName.charAt(0)}</Text>
              </View>

              <Text style={styles.savedPassTitle}>{pass.satelliteName}</Text>

              <View style={styles.savedPassMetaRow}>
                <Text style={styles.savedPassTime}>AOS {formatPassTime(pass.passTime)}</Text>
                <Text style={styles.savedPassTime}>LOS {formatPassTime(pass.passEndTime)}</Text>
                <Text style={styles.savedPassCountdown}>{formatTimeUntil(pass.passTime, pass.passEndTime)}</Text>
              </View>

              <Text style={styles.savedPassSubtitle}>Max elev {pass.maxElevation.toFixed(2)}°</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <SatellitePassCards />
      </ScrollView>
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
});