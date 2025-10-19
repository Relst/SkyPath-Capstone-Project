import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";
const BORDER_COLOR = "#BFC5D6";

async function repopulateSatelliteDatabase(db: ExpoSQLiteDrizzleDB) {
  // Await Karanbir implementation
  console.log("Repopulating Satellite Database");
}

async function recalculateSatellitePasses(db: ExpoSQLiteDrizzleDB) {
  // Await Karanbir implementation
  console.log("Recalculating Satellite Passes");
}

async function clearFavouriteSatellites(db: ExpoSQLiteDrizzleDB) {
  // Await Karanbir implementation
  console.log("Clearing Favourite Satellites");
}

export default function DatabaseOptions() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [showRepopInfo, setShowRepopInfo] = useState(false);
  const [showRecalcInfo, setShowRecalcInfo] = useState(false);
  const [showClearInfo, setShowClearInfo] = useState(false);

  const handleDatabaseRepopulation = () => {
    Alert.alert("Confirm Repopulate", "Are you sure you want to repopulate the satellite data?", [
      { text: "Cancel", style: "cancel" },
      { text: "Repopulate", style: "destructive", onPress: (() => repopulateSatelliteDatabase(db)) },
    ]);
  };

  const handlePassRecalculation = () => {
    Alert.alert("Confirm Recalculate", "Are you sure you want to recalculate satellite passes?", [
      { text: "Cancel", style: "cancel" },
      { text: "Recalculate", style: "destructive", onPress: (() => recalculateSatellitePasses(db)) },
    ]);
  };

  const handleClearFavourites = () => {
    Alert.alert("Confirm Clear", "Are you sure you want to clear all favourite satellites?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: (() => clearFavouriteSatellites(db)) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Text style={styles.subtitle}>
        Manage your local satellite data: repopulate the satellite database with the latest TLEs, recalculate upcoming satellite passes, or clear saved favourite satellites.
      </Text>

      <View style={styles.buttonSection}>
        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handleDatabaseRepopulation}
          >
            <Text style={styles.menuButtonText}>Repopulate Satellite Data</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoOverlay} onPress={() => setShowRepopInfo(v => !v)} accessibilityLabel="Repopulate info">
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
        </View>
        {showRepopInfo && (
          <Text style={styles.repopHiddenText}>Downloads the latest TLE data and repopulates the satellite database. This happens automatically and can be configured through the user specifications page.</Text>
        )}

        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handlePassRecalculation}
          >
            <Text style={styles.menuButtonText}>Recalculate Satellite Passes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoOverlay} onPress={() => setShowRecalcInfo(v => !v)} accessibilityLabel="Recalculate info">
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
        </View>
        {showRecalcInfo && (
          <Text style={styles.repopHiddenText}>Recalculates upcoming passes using current satellite and observer data; may take a few seconds.</Text>
        )}

        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handleClearFavourites}
          >
            <Text style={styles.menuButtonText}>Clear Favourite Satellites</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoOverlay} onPress={() => setShowClearInfo(v => !v)} accessibilityLabel="Clear favourites info">
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
        </View>
        {showClearInfo && (
          <Text style={styles.repopHiddenText}>Removes all favourite satellites from local storage. This action cannot be undone.</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BG_COLOUR,
  },
  backButton: {
    marginRight: 8,
    height: 40,
    width: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: TEXT_COLOR,
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    flex: 1,
    marginRight: 40,
    letterSpacing: 0.5,
  },
  subtitle: {
    color: SUBTEXT_COLOR,
    fontSize: 14,
    marginBottom: 18,
    marginTop: 10,
    textAlign: "left",
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  buttonText: {
    color: SUBTEXT_COLOR,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 18,
    paddingHorizontal: 16, 
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  infoInlineText: {
    color: SUBTEXT_COLOR,
    fontSize: 14,
    paddingRight: 16,
  },
  buttonSection: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  menuButton: {
    borderColor: BORDER_COLOR,
    borderWidth: 1.5,
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 18,
    marginBottom: 9,
    alignItems: "center",
    justifyContent: 'center',
    width: '100%',
    backgroundColor: "transparent",
  },
  menuButtonText: {
    color: TEXT_COLOR,
    fontSize: 17,
    fontWeight: "400",
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  repopulateWrapper: {
    position: 'relative',
  },
  infoOverlay: {
    position: 'absolute',
    left: 12,
    top: 8,
    zIndex: 10,
  },
  infoCircleSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#bfc8e6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  repopHiddenText: {
    color: SUBTEXT_COLOR,
    fontSize: 13,
    paddingHorizontal: 16,
    marginBottom: 15,
  },
});