import { SafeAreaView, Button, View, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import {useDrizzleDB} from "@/DB/Drizzle-Provider"
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import { Satellites } from "@/DB/schema";

async function deleteAllSatellites(db : ExpoSQLiteDatabase){
    await db.delete(Satellites);
    db.$count(Satellites).then(s=> console.log(s));
}


export default function DatabaseOptions() {
  const router = useRouter();
  const db = useDrizzleDB();

  const handleDeleteAll = () => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete all satellites?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: (() => deleteAllSatellites(db) )},
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Button title="View Satellites Database" onPress={() => router.push("/settings/databaseView")} />
      <Button title="Change Multiple Query Flags" onPress={() => router.push("/settings/databaseQuery")} />
      <Button title="Delete All Satellites" color="red" onPress={handleDeleteAll} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: "space-around" }
});
