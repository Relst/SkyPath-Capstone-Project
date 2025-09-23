import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { useRefreshQuota } from "@/services/ApiQuery";
import {useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {NUMBER_OF_BULK_SATELLITE_REFRESHES, NUMBER_OF_SINGULAR_SATELLITE_REFRESHES} from "@/app/_layout"; // Adjust path if needed

const satellites = [
  { name: "CUBEL", link: "/aLink/" },
  { name: "FOX-1A(A0-85)", link: "/aLink/" },
  { name: "ISS (ZARYA)", link: "/aLink/" },
  { name: "QUBE", link: "/aLink/" },
  { name: "SL-16 DEB", link: "/aLink/" },
];

  function getTimeTillNextHour() {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setMinutes(0, 0, 0); // reset to start of current hour
    nextHour.setHours(nextHour.getHours() + 1); // go to next hour
    return toString(nextHour.getTime() - now.getTime()); // milliseconds left
  }

  const toString = ( date : number) =>{
      const currentTime = new Date(date);
      return {minutes : currentTime.getMinutes(), seconds : currentTime.getSeconds()};
  }



export default function HomeScreen() {
  const router = useRouter();
  const { singularRemaining, bulkRemaining, isLoading } = useRefreshQuota();
  const [time, setTime] = useState(getTimeTillNextHour());



  useEffect(() => {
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




    return () => clearInterval(interval)
  }, [])


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="rocket" size={32} color="#fff" />
        <Text style={styles.title}>SkyPath</Text>
      </View>

      {/* Quota Display */}
      {isLoading ? (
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
      )}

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
          placeholder="Search a Satellite"
          placeholderTextColor="#AAA"
        />
        <Ionicons name="mic" size={20} color="#AAA" style={{ marginLeft: 8 }} />
      </View>

      {/* Satellites section */}
      <View style={styles.satellitesList}>
        <Text style={styles.sectionTitle}>Satellites</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satelliteRow}>
          {satellites.map((sat, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.satelliteBox}
              onPress={() => router.push(sat.link)}
            >
              <View style={styles.satelliteIcon} />
              <Text style={styles.satelliteName}>{sat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18213B",
    paddingHorizontal: 20,
    paddingTop: 70,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
    marginLeft: 12,
  },
  quotaRow: {
    marginBottom: 12,
  },
  quotaText: {
    color: "#fff",
    fontSize: 14,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#232C48",
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 20,
    height: 40,
  },
  searchInput: {
    flex: 1,
    color: "#fff",
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 8,
  },
  satellitesList: {
    marginBottom: 10,
  },
  satelliteRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  satelliteBox: {
    alignItems: "center",
    marginRight: 16,
  },
  satelliteIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#8791a8ff",
    marginBottom: 8,
  },
  satelliteName: {
    color: "#fff",
    fontSize: 14,
  },
});
