import { deleteAllSatellites, dropSatellitesTable, ensureDatabase } from "@/services/dbService";
import { useRouter } from "expo-router";
import { Button, SafeAreaView, Text } from "react-native";
import {deleteAllSatellites, dropSatellitesTable, ensureDatabase} from "@/services/dbService";
import {useDrizzleDB, useDrizzleWithMigrations} from "@/DB/Drizzle-Provider";
import {SatelliteCatalogue, Satellites} from "@/DB/schema";
import {sql} from "drizzle-orm";
import {migrate} from "drizzle-orm/expo-sqlite/migrator";
import migrations from "@/drizzle/migrations";
import {useSQLiteContext} from "expo-sqlite";

const BG_COLOUR = "#1B263B";
const BUTTON_COLOUR = "#007AFF";
const DANGER_COLOUR = "#c33";
const TEXT_COLOR = "#fff";

async function resetAndShowTables(db) {
    // Drop tables
    await db.run(sql`DROP TABLE IF EXISTS Satellites`);
    await db.run(sql`DROP TABLE IF EXISTS SatelliteCatalogue`);
    await db.run(sql`DROP TABLE IF EXISTS __drizzle_migrations`);

    // Run migrations to recreate tables
    await migrate(db, migrations);
    console.log('Migrations Finished');

    // Now it's safe to query the tables
    const count = await db.$count(Satellites);
    console.log('Satellite table count:', count)
}



export default function ApplicationSettings() {
  const router = useRouter();
  const db = useDrizzleDB();

  const logTables = async () => {
    const result = await db.all(
        sql`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;`
    );
    const tableNames = result.map(row => row.name).join(", ");
    alert(
      `Application Reset and Migrations Complete!\n\n` +
      `Tables in Database:\n` +
      tableNames.split(", ")
          .filter(name => !name.toLowerCase().includes("sqlite") && !name.toLowerCase().includes("migrations"))
          .map(name => `- ${name}`)
          .join("\n")
    );

};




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
        onPress={async () => {
            await resetAndShowTables(db);
            await logTables();

        }}
      />
    </SafeAreaView>
  );
}
