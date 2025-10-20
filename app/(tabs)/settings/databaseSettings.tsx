import CompletionModal from "@/app/modals/CompletionModal";
import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { FavouriteSatellitePasses, FavouriteSatellites, SatelliteCatalogue, Satellites } from "@/DB/schema";
import { checkAndUpdateCatalogue, recomputeAllPasses } from "@/hooks/useAppBackgroundUpdater";
import { addBackFavouriteSatellites } from "@/services/favouriteSatellites";
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";
const BORDER_COLOR = "#BFC5D6";

async function repopulateSatelliteDatabase(
  db: ExpoSQLiteDrizzleDB,
  showModal: (b: boolean) => void,
  setName?: (s: string) => void
) {
  const favourites = db
  .select()
  .from(FavouriteSatellites)
  .all()
  .flatMap(row => row.noradId);
  await db.delete(SatelliteCatalogue);
  await db.delete(Satellites);
  await checkAndUpdateCatalogue(db, showModal, setName);
  if (favourites.length > 0) {await addBackFavouriteSatellites(favourites,db)};
  await recomputeAllPasses(db);
}

async function recalculateSatellitePasses(
  db: ExpoSQLiteDrizzleDB,
  showModal: (b: boolean) => void,
  setName?: (s: string) => void
) {
  await db.delete(FavouriteSatellitePasses);
  if (setName) setName("Recalculating All Passes");
  if (showModal) showModal(true);
  await recomputeAllPasses(db);
  if (showModal) showModal(false);
}

async function clearFavouriteSatellites(
  db: ExpoSQLiteDrizzleDB,
  showModal: (b: boolean) => void,
  setName?: (s: string) => void
) {
  if (setName) setName("Removing All Favourite Satellites");
  await new Promise(resolve => setTimeout(resolve, 500));
  if (showModal) showModal(true);
  await db.delete(FavouriteSatellites);
  if (showModal) showModal(false);
}

export default function DatabaseOptions() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [showRepopInfo, setShowRepopInfo] = useState(false);
  const [showRecalcInfo, setShowRecalcInfo] = useState(false);
  const [showClearInfo, setShowClearInfo] = useState(false);
  const [showWorkingModal, setShowWorkingModal] = useState(false);
  const [workingMessage, setWorkingMessage] = useState("Processing...");
  const [completionMessage, setCompletionMessage] = useState("");
  const [showCompletion, setShowCompletion] = useState(false);

  const handleDatabaseRepopulation = () => {
    Alert.alert(
      "Repopulate Database",
      "Are you sure you want to repopulate the satellite data? This will download the latest TLE and Catalogue data.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Repopulate",
          style: "destructive",
          onPress: async () => {
            setShowCompletion(false);
            setWorkingMessage("Updating Satellite Data...");
            setShowWorkingModal(true);
            await repopulateSatelliteDatabase(db, setShowWorkingModal, setWorkingMessage);
            setShowWorkingModal(false);
            setCompletionMessage("Satellite database has been successfully repopulated.");
            setShowCompletion(true);
          }
        },
      ]
    );
  };

  const handlePassRecalculation = () => {
    Alert.alert(
      "Recalculate Passes",
      "Are you sure you want to recalculate all satellite passes?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Recalculate",
          style: "destructive",
          onPress: async () => {
            setShowCompletion(false);
            setWorkingMessage("Recalculating Passes...");
            setShowWorkingModal(true);
            await recalculateSatellitePasses(db, setShowWorkingModal, setWorkingMessage);
            await new Promise(resolve => setTimeout(resolve, 500));
            setShowWorkingModal(false);
            setCompletionMessage("All satellite passes have been successfully recalculated.");
            setShowCompletion(true);
          }
        },
      ]
    );
  };

  const handleClearFavourites = () => {
    Alert.alert(
      "Clear Favourites",
      "Are you sure you want to clear all favourite satellites? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            setShowCompletion(false);
            setWorkingMessage("Clearing Favourites...");
            setShowWorkingModal(true);
            await clearFavouriteSatellites(db, setShowWorkingModal, setWorkingMessage);
            await new Promise(resolve => setTimeout(resolve, 500));
            setShowWorkingModal(false);
            setCompletionMessage("All favourite satellites have been removed.");
            setShowCompletion(true);
          }
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Text style={styles.subtitle}>
        Manage your local satellite data: repopulate the satellite database with the latest TLEs, recalculate upcoming satellite passes, or clear saved favourite satellites.
      </Text>

      {showWorkingModal && (
        <RefreshApplicationModal visible={showWorkingModal} message={workingMessage} />
      )}

      <CompletionModal
        visible={showCompletion}
        message={completionMessage}
        onClose={() => setShowCompletion(false)}
      />

      <View style={styles.buttonSection}>
        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handleDatabaseRepopulation}
          >
            <Text style={styles.menuButtonText}>Repopulate Satellite Data</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.infoOverlay}
            onPress={() => setShowRepopInfo(v => !v)}
            accessibilityLabel="Repopulate info"
          >
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
          {showRepopInfo && (
          <Text style={styles.repopHiddenText}>
            Manually downloads the latest TLE data and repopulates the satellite database.{"\n\n"}
            <Text style={styles.warningText}>ONLY USE IF NECESSARY TO AVOID TIMEOUT/BAN FROM CELESTRAK API.</Text>

          </Text>
        )}
        </View>

        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handlePassRecalculation}
          >
            <Text style={styles.menuButtonText}>Recalculate Satellite Passes</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.infoOverlay}
            onPress={() => setShowRecalcInfo(v => !v)}
            accessibilityLabel="Recalculate info"
          >
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
          {showRecalcInfo && (
          <Text style={styles.repopHiddenText}>
            Recalculates upcoming passes using current satellite and observer data; may take a few seconds.
          </Text>
        )}
        </View>

        <View style={styles.repopulateWrapper}>
          <TouchableOpacity
            style={styles.menuButton}
            activeOpacity={0.7}
            onPress={handleClearFavourites}
          >
            <Text style={styles.menuButtonText}>Clear Favourite Satellites</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.infoOverlay}
            onPress={() => setShowClearInfo(v => !v)}
            accessibilityLabel="Clear favourites info"
          >
            <View style={styles.infoCircleSmall}>
              <MaterialIcons name="info-outline" size={28} color="#222" />
            </View>
          </TouchableOpacity>
          {showClearInfo && (
          <Text style={styles.repopHiddenText}>
            Removes all favourite satellites from local storage. This action cannot be undone.
          </Text>
        )}
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BG_COLOUR,
    paddingTop: 50,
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
    marginBottom: 8,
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
    marginBottom: 10,
    lineHeight: 15,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  warningText: {
    fontStyle: "italic",
    fontWeight: "bold"
  },
});