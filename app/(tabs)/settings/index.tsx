import { deleteAllSatellites, dropSatellitesTable, ensureDatabase } from "@/services/dbService";
import { useRouter } from "expo-router";
import { Button, SafeAreaView, Text } from "react-native";

const BG_COLOUR = "#1B263B";
const BUTTON_COLOUR = "#007AFF";
const DANGER_COLOUR = "#c33";
const TEXT_COLOR = "#fff";

const ApplicationResetProtocol = () => {
    deleteAllSatellites().then(s => {console.log("All Satellites deleted from local database.")});
    dropSatellitesTable().then(s => {console.log("Satellites table dropped from local database.")});
    ensureDatabase().then(s => {console.log("Database re-initialized.")});
    alert("Application has been reset!");
}


export default function ApplicationSettings() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 20, marginBottom: 20 }}>
        Application Settings Page
      </Text>

      {/* Navigate to User Settings */}
      <Button
          title="User Settings"
          onPress={() => router.push("/settings/userSettings")}
        />
      <Button
          title="Database Options"
          onPress={() => router.push("/settings/databaseSettings")}
      />


      {/* Reset Application (example action) */}
      <Button
        title="Reset Application"
        color="red"
        onPress={() => {
          ApplicationResetProtocol()
        }}
      />
    </SafeAreaView>
  );
}
