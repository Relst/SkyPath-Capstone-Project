import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { FavouriteSatellitePasses, Satellites } from "@/DB/schema";
import { getSettings } from "@/services/settingServices";
import { useBackgroundStore } from "@/stores/backgroundStores";
import { asc, eq } from "drizzle-orm";
import { File, Paths } from "expo-file-system";
import { useFocusEffect, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import Papa from "papaparse";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {getLocationFromSettings} from "@/services/utils";
import {LOCATION} from "@/types/Settings";

async function downloadSavedPasses(db: ExpoSQLiteDrizzleDB) {
  const settings = await getSettings();
  const MIN_ELEVATION = settings.MIN_ELEVATION;

  const passes = db
    .select({
      noradId: FavouriteSatellitePasses.noradId,
      name: Satellites.name,
      tle1: Satellites.tle1,
      tle2: Satellites.tle2,
      aos: FavouriteSatellitePasses.aos,
      los: FavouriteSatellitePasses.los,
      aos0: FavouriteSatellitePasses.aos0,
      los0: FavouriteSatellitePasses.los0,
      maxElevation: FavouriteSatellitePasses.maxElevation,
      maxElevationTime: FavouriteSatellitePasses.maxElevationTime,
      duration: FavouriteSatellitePasses.duration,
    })
    .from(FavouriteSatellitePasses)
    .innerJoin(Satellites, eq(FavouriteSatellitePasses.noradId, Satellites.noradId))
    .all();

  return { passes, MIN_ELEVATION };
}

function formatCSV(passes: any[], MIN_ELEVATION: number, location : LOCATION) {
  const data = passes.map(pass => ({
    [`NORAD_ID`]: pass.noradId,
    [`NAME`]: pass.name,
    [`TLE`]: `${pass.tle1}\n${pass.tle2}`,       // combine TLE lines
    [`AOS_0`]: pass.aos0,
    [`LOS_0`]: pass.los0,
    [`AOS_${MIN_ELEVATION}`]: pass.aos,       // adjusted AOS
    [`LOS_${MIN_ELEVATION}`]: pass.los,       // adjusted LOS
    [`MAX_ELEVATION`]: pass.maxElevation,
    [`MAX_ELEVATION_TIME`]: pass.maxElevationTime,
    [`DURATION`]: pass.duration,
    [`USER_LONGITUDE`] : location.LONGITUDE,
    [`USER_LATITUDE`] : location.LATITUDE,
    [`USER_ALTITUDE`] : location.ALTITUDE,
  }));

  return Papa.unparse(data);
}

function getLocalTimestamp(prefix = "satellite_passes") {
  const now = new Date();

  // Format using local timezone
  const parts = now.toLocaleString("en-NZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).replace(/[/, ]/g, "_"); // Replace slashes/spaces with underscores

  return `${prefix}_${parts}`;
}

export async function shareFavouritePassesCSV(db: ExpoSQLiteDrizzleDB) {
  const { passes, MIN_ELEVATION } = await downloadSavedPasses(db);

  if (passes.length === 0) {
    alert("No favourite passes to export.");
    return;
  }
  const location = await getLocationFromSettings(db);

  const csvString = formatCSV(passes, MIN_ELEVATION, location);
  const uri = getLocalTimestamp("satellite_passes") + ".csv";
  const file = new File(Paths.cache, uri);
  file.write(csvString);

  // Open sharing dialog
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Share Satellite Passes CSV',
      UTI: 'public.comma-separated-values-text',
    });
  } else {
    alert("Sharing not available on this device. CSV saved at: " + file.uri);
  }
}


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

function getAllSavedPasses(db : ExpoSQLiteDrizzleDB){
  const passes = db.select({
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
  return passes;
}


export default function SavedPassesPage() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [passes, setPasses] = useState<SavedPass[]>([]);
  const isRefreshingPasses = useBackgroundStore((state) => state.isRefreshingPasses);

  const handlePassDownload = () => {
    Alert.alert("Confirm Download", "Are you sure you want to download the saved passes?", [
      { text: "Cancel", style: "cancel" },
      { text: "Download", style: "default", onPress: (() => shareFavouritePassesCSV(db)) },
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
        const savedPasses =  getAllSavedPasses(db);
        setPasses(savedPasses ?? []);
      };
      fetchPasses();
      return () => {}; // cleanup on blur

    }, [])
  );

  useEffect(() => {
    if (!isRefreshingPasses) {
      const fetchPasses = async () => {
        console.log("Fetching Passes (refresh completed)");
        const savedPasses = getAllSavedPasses(db);
        setPasses(savedPasses ?? []);
      };
      fetchPasses();
    }
  }, [isRefreshingPasses]);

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

      <Text style={styles.header}>Upcoming Passes {passes.length}</Text>
      <FlatList
        data={passes}
        keyExtractor={(item) => `${item.id}-${item.passTime}`}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        ListHeaderComponent={
          isRefreshingPasses ? (
            <View style={styles.refreshingHeader}>
              <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.refreshingText}>Updating passes...</Text>
            </View>
          ) : null
        }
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
  refreshingHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  paddingVertical: 12,
  backgroundColor: "#232C48",
  borderRadius: 12,
  marginHorizontal: 16,
  marginBottom: 12,
},
refreshingText: {
  color: "#bfc8e6",
  fontSize: 14,
},
});
