import { useRouter, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import {FavouriteSatellitePasses, Satellites} from "@/DB/schema";
import {asc, desc, eq} from "drizzle-orm";

// Example type for a saved pass
interface SavedPass {
  id: number;
  satelliteName: string;
  passTime: string; // ISO string
  passEndTime: string; // ISO string
  aos0: string; // ISO string
  los0: string; // ISO string
  maxElevation: number;
}

async function downloadSavedPasses() {
  // Await Karanbir implementation
  console.log("Downloading Saved Passes");
}

export default function SavedPassesPage() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [passes, setPasses] = useState<SavedPass[]>([]);

  const handlePassDownload = () => {
    Alert.alert("Confirm Download", "Are you sure you want to download the saved passes?", [
      { text: "Cancel", style: "cancel" },
      { text: "Download", style: "default", onPress: downloadSavedPasses },
    ]);
  };

  const navigateToDetailsToSpecificPass = useCallback(
    (pass: SavedPass) => {
      const satId = pass.id;
      const aos0 = pass.aos0;
      const los0 = pass.los0;
      if (!satId || !aos0 || !los0) return;
      router.push({
        pathname: '/satelliteDetails',
        params: {
          id: satId,
          passAos: aos0,
          passLos: los0
        }
      });
    },
    [router]
  );

  // Fetch passes from DB on focus
  useFocusEffect(
    useCallback(() => {
      const fetchPasses = async () => {
          console.log("Fetching Passes")
        // replace with your DB fetch
        const savedPasses =  db.select({
                id: FavouriteSatellitePasses.noradId,
                satelliteName: Satellites.name,
                passTime: FavouriteSatellitePasses.aos,
                passEndTime : FavouriteSatellitePasses.los,
                aos0 : FavouriteSatellitePasses.aos0,
                los0 : FavouriteSatellitePasses.los0,
                maxElevation: FavouriteSatellitePasses.maxElevation
            })
            .from(FavouriteSatellitePasses)
            .innerJoin(Satellites, eq(FavouriteSatellitePasses.noradId, Satellites.noradId))
            .orderBy(asc(FavouriteSatellitePasses.aos))
            .all()
          ;
        setPasses(savedPasses ?? []);
      };
      fetchPasses();
      const timer = setInterval(fetchPasses, 30 * 1000); // refresh every minute
      return () => clearInterval(timer); // cleanup on blur

    }, [])
  );

  const formatPassTime = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      day: "numeric",
      month: "short",
    });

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

  const renderItem = ({ item }: { item: SavedPass }) => (
    <TouchableOpacity style={styles.passItem} activeOpacity={0.7} onPress={() =>navigateToDetailsToSpecificPass(item)}>
      <View style={styles.passHeader}>
        <Text style={styles.passName}>{item.satelliteName}</Text>
          <View style={styles.passTimes}>
            <Text style={styles.passTime}>AOS: {formatPassTime(item.passTime)}</Text>
            <Text style={styles.passEndTime}>LOS: {formatPassTime(item.passEndTime)}</Text>
          </View>
      </View>
      <Text style={styles.passElevation}>Max Elev: {item.maxElevation.toFixed(2)}°</Text>
        <Text style={styles.passElevation}>Norad Id: {item.id}</Text>
      <Text style={styles.passCountdown}>{formatTimeUntil(item.passTime, item.passEndTime)}</Text>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No saved passes yet.</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Back button */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Text style={styles.buttonText}>← Back</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={handlePassDownload}
        style={styles.saveButton}
      >
        <Text style={styles.buttonText}>↓ Save</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Upcoming Passes</Text>

      <FlatList
        data={passes}
        keyExtractor={(item) => `${item.id}-${item.passTime}`}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={
          passes.length === 0 ? styles.emptyContent : styles.listContent
        }
      />
    </View>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18213B",
    paddingTop: 50,
  },
  backButton: {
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
  },
  buttonText: {
    color: "#bfc8e6",
    fontWeight: "600",
    fontSize: 16,
  },
  saveButton: {
    position: "absolute",
    top: 50,
    right: 16,
    zIndex: 10,
    backgroundColor: "#202a3c",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#8994b6ff",
  },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#f0efec",
    marginTop : 45,
    marginBottom: 16,
    textAlign: "center",
  },
  listContent: {
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  passItem: {
    backgroundColor: "#232C48",
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  passHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  marginBottom: 4,
  alignItems: "flex-start", // align top
  },
  passTimes: {
    flexDirection: "column", // stack vertically
    alignItems: "flex-end",  // right-align text
  },
  passTime: {
    color: "#bfc8e6",
    fontSize: 14,
  },
  passEndTime: {
    color: "#bfc8e6",
    fontSize: 14,
  },
  passName: {
    color: "#f0efec",
    fontSize: 16,
    fontWeight: "700",
  },
  passElevation: {
    color: "#bfc8e6",
    fontSize: 14,
    marginBottom: 2,
  },
  passCountdown: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "#bfc8e6",
    fontSize: 16,
  },
});
