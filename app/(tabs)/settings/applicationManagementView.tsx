import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { sql } from "drizzle-orm";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { Satellites } from "@/DB/schema";
import migrations from "@/drizzle/migrations";
import { checkAndUpdateCatalogue, checkAndUpdateSatellites, recomputeAllPasses } from "@/hooks/useAppBackgroundUpdater";
import { addBackFavouriteSatellites } from "@/services/favouriteSatellites";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";



const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";


export const baseNoradIds = [25544]

export async function remakeTables(db : ExpoSQLiteDrizzleDB) {
  db.run(sql`DROP TABLE IF EXISTS Satellites`);
  db.run(sql`DROP TABLE IF EXISTS SatelliteCatalogue`);
  db.run(sql`DROP TABLE IF EXISTS Favourites`);
  db.run(sql`DROP TABLE IF EXISTS FavouriteSatellitePasses`);
  db.run(sql`DROP TABLE IF EXISTS __drizzle_migrations`);

  await migrate(db, migrations);
  console.log('Migrations Finished');
}

async function resetAndShowTables(db : ExpoSQLiteDrizzleDB,
                                  showModal: (b : boolean) => void,
                                  setName : (s : string) => void
) {

  if (showModal) showModal(true);
  if (setName) setName("Resetting application...");

    //Drop tables
  db.run(sql`DROP TABLE IF EXISTS Satellites`);
  db.run(sql`DROP TABLE IF EXISTS SatelliteCatalogue`);
  db.run(sql`DROP TABLE IF EXISTS Favourites`);
  db.run(sql`DROP TABLE IF EXISTS FavouriteSatellitePasses`);
  db.run(sql`DROP TABLE IF EXISTS __drizzle_migrations`);

  //Run migrations to recreate tables
  if (setName) setName("Running migrations...");
  await migrate(db, migrations);
  console.log('Migrations Finished');

  //Now its safe to query the tables
  const count = await db.$count(Satellites);
  console.log('Satellite table count:', count)

  setName("Fetching Satellite Catalogue");
  await checkAndUpdateCatalogue(db, showModal, setName, "Fetching");
  await checkAndUpdateSatellites(db, showModal, setName);
  await addBackFavouriteSatellites(baseNoradIds, db);
  if (setName) setName("Recomputing Passes");
  if (showModal) showModal(true);
  await new Promise(resolve => setTimeout(resolve, 500));
  await recomputeAllPasses(db);
  await new Promise(resolve => setTimeout(resolve, 500));
  if (showModal) showModal(false);


}


export default function ApplicationManagementView() {
  const router = useRouter();
  const db = useDrizzleDB();
  const [showModal, setShowModal] = useState(false);
  const [name , setName] = useState("Fetching Data");

  const logTables = async () => {
    const result = await db.all<{ name: string }>(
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
    <SafeAreaView style={styles.container}>
      
      {showModal && (
          <RefreshApplicationModal visible={showModal} message={name} />
      )}

      <Text style={styles.subtitle}>
        Adjust core app options or reset Skypath to its original setup.
      </Text>
      <TouchableOpacity style={styles.resetButton} activeOpacity={0.8} onPress={
        async () => {
            await resetAndShowTables(db, setShowModal, setName);
            await logTables();
        }}>
        <Text style={styles.resetButtonText}>Reset Application</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOUR,
    paddingHorizontal: 0,
    paddingTop: 50,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 34,
    marginBottom: 8,
    width: "100%",
    paddingLeft: 12,
  },
  backButton: {
    marginRight: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: TEXT_COLOR,
    textAlign: "left",
    flex: 1,
    marginLeft: 4,
  },
  subtitle: {
    color: SUBTEXT_COLOR,
    fontSize: 14,
    marginLeft: 16,
    marginBottom: 18,
    marginTop: 10,
    textAlign: "left",
  },
  // Karanbir's last adjustment
  // TODO: review and clean later
  // resetButton: {
  //   width: "80%",
  //   alignSelf: "center",
  //   backgroundColor: "transparent",
  //   borderWidth: 2,
  //   borderColor: SUBTEXT_COLOR,
  //   borderRadius: 32,
  //   paddingVertical: 25,
  //   paddingHorizontal: 16,
  //   marginTop: 0,
  //   marginBottom: 0,
  //   justifyContent: "center",
  //   alignItems: "center",
  // },
  // resetButtonText: {
  //   color: TEXT_COLOR,
  //   fontWeight: "bold",
  //   fontSize: 16,
  //   letterSpacing: 0.5,
  // },
  resetButton: {
    width: "92%",
    alignSelf: "center",
    backgroundColor: "#BFC5D6",
    borderRadius: 20,
    paddingVertical: 10, // MATT KEANE - changed as needed - default: 8
    paddingHorizontal: 14,
    marginTop: 0,
    marginBottom: 0,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  resetButtonText: {
    color: "#232C48",
    // fontWeight: "bold",
    fontSize: 15,
    paddingLeft: 2,
    paddingVertical: 2,
    textAlign: "left",
    // justifyContent: "center",
    // alignSelf: "center",
  },
});