import { SafeAreaView, Button, View, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import {useDrizzleDB} from "@/DB/Drizzle-Provider"
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import { Satellites } from "@/DB/schema";
import { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { useRouter } from "expo-router";
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";
const BORDER_COLOR = "#BFC5D6";

async function deleteAllSatellites(db: ExpoSQLiteDatabase) {
  await db.delete(Satellites);
  db.$count(Satellites).then(s => console.log(s));
}

export default function DatabaseOptions() {
  const router = useRouter();
  const db = useDrizzleDB();

  const handleDeleteAll = () => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete all satellites?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: (() => deleteAllSatellites(db)) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Text style={styles.subtitle}>
        Customize the way how you want to update your satellites, check locations, and check other user information
      </Text>

      <View style={styles.buttonSection}>
        <TouchableOpacity
          style={styles.menuButton}
          activeOpacity={0.7}
          onPress={() => router.push("/settings/databaseView")}
        >
          <Text style={styles.menuButtonText}>View Satellites Database</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuButton}
          activeOpacity={0.7}
          onPress={() => router.push("/settings/databaseQuery")}
        >
          <Text style={styles.menuButtonText}>Change multiple query flags</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuButton}
          activeOpacity={0.7}
          onPress={handleDeleteAll}
        >
          <Text style={styles.menuButtonText}>Delete All Satellites</Text>
        </TouchableOpacity>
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
    marginBottom: 18,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  menuButtonText: {
    color: TEXT_COLOR,
    fontSize: 17,
    fontWeight: "400",
    letterSpacing: 0.2,
  },
});