import { ExpoSQLiteDrizzleDB, useDrizzleDB } from "@/DB/Drizzle-Provider";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { Satellites } from "@/DB/schema";
import migrations from "@/drizzle/migrations";
import {checkAndUpdateCatalogue, checkAndUpdateSatellites, recomputeAllPasses} from "@/hooks/useAppBackgroundUpdater";
import { addBackFavouriteSatellites } from "@/services/favouriteSatellites";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import React, { useState } from "react";

const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";
const BORDER_COLOR = "#BFC5D6";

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
    //Drop tables
  db.run(sql`DROP TABLE IF EXISTS Satellites`);
  db.run(sql`DROP TABLE IF EXISTS SatelliteCatalogue`);
  db.run(sql`DROP TABLE IF EXISTS Favourites`);
  db.run(sql`DROP TABLE IF EXISTS FavouriteSatellitePasses`);
  db.run(sql`DROP TABLE IF EXISTS __drizzle_migrations`);

  //Run migrations to recreate tables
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

export default function ApplicationSettings() {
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
      <View style={styles.innerContainer}>
        <View style={styles.headerRow}>
          <Image
            source={require("../../../assets/images/skypath-logo-transparent.png")}
            style={styles.logo}
          />
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Settings</Text>
          </View>
        </View>

        {showModal && (
            <RefreshApplicationModal visible={showModal} message={name} />
        )}

        <View style={styles.menuSection}>
          {/*User specifications*/}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/userSettings")}
          >
            <Ionicons name="person-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>User Specifications</Text>
              <Text style={styles.menuDescription}>
                Customize the way how you want to update your satellites, check locations, and check other user information
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>

        {/* Application management */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/applicationManagementView")}
            >
              <Ionicons name="phone-portrait-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
              <View style={styles.menuTextBlock}>
                <Text style={styles.menuTitle}>Application Management</Text>
                <Text style={styles.menuDescription}>
                  Adjust core app options or reset Skypath to its original setup.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
            </TouchableOpacity>

          {/*Database*/}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/databaseSettings")}
          >
            <Ionicons name="archive-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>Database</Text>
              <Text style={styles.menuDescription}>
                Manage satellite data, upcoming passes, and saved favourites.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>


          {/*Additional Resources*/}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/additionalResourcesView")}
          >
            <Ionicons name="archive-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>Additional Resources</Text>
              <Text style={styles.menuDescription}>
                Check out other places for helpful information to learn more about Skypath.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>

          {/*Help Centre*/}
          <TouchableOpacity
            style={[styles.menuItem, { marginBottom: 32 }]}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/helpCentreView")}
          >
            <Ionicons name="help-circle-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>Help Center</Text>
              <Text style={styles.menuDescription}>
                Need help? Browse FAQs or contact our support team.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>
        </View>

        <View style={styles.resetButtonContainer}>
          <TouchableOpacity
            style={styles.resetButton}
            activeOpacity={0.7}
            onPress={async () => {
            await resetAndShowTables(db, setShowModal, setName);
            await logTables();
            }}
          >
            <Text style={styles.resetButtonText}>Reset Application</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOUR,
    justifyContent: "center",
    alignItems: "center",
  },
  innerContainer: {
    width: "92%",
    alignSelf: "center",
    flex: 1,
    justifyContent: "flex-start",
  },
  headerRow: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 10,
    width: "100%",
    justifyContent: "center",
    height: 40,
  },
  logo: {
    width: 34,
    height: 34,
    resizeMode: "contain",
    position: "absolute",
    left: -1,
  },
  titleContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: TEXT_COLOR,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  menuSection: {
    marginBottom: 16,
    marginTop: 10,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  menuIcon: {
    marginRight: 16,
    marginTop: 4,
  },
  menuTextBlock: {
    flex: 1,
    marginRight: 8,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 2,
  },
  menuDescription: {
    color: SUBTEXT_COLOR,
    fontSize: 12,
    marginBottom: 0,
    marginTop: 2,
    lineHeight: 18,
  },
  menuArrow: {
    marginLeft: 10,
    marginTop: 22,
  },
  resetButtonContainer: {
    marginTop: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  resetButton: {
    borderWidth: 2,
    borderColor: BORDER_COLOR,
    borderRadius: 32,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: "80%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  resetButtonText: {
    color: TEXT_COLOR,
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 0.5,
  },
});