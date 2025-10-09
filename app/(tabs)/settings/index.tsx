import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Satellites } from "@/DB/schema";
import migrations from "@/drizzle/migrations";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";


const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";
const BORDER_COLOR = "#BFC5D6";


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
    <SafeAreaView style={styles.container}>
      <View style={styles.innerContainer}>
         <View style={styles.headerRow}>
          <Image
            source={require("../../../assets/images/skypath-logo-transparent.png")}
            style={styles.logo}
          />
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.menuSection}>
          {/* User specifications */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/userSettings")}
          >
            <Ionicons name="person-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>User specifications</Text>
              <Text style={styles.menuDescription}>
                Customize the way how you want to update your satellites, check locations, and check other user information
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>

          {/* Database */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/databaseSettings")}
          >
            <Ionicons name="archive-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>Database</Text>
              <Text style={styles.menuDescription}>
                Delve into the satellite database in more depth, delete satellites, or change the multiple query flags in your own bidding
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={SUBTEXT_COLOR} style={styles.menuArrow} />
          </TouchableOpacity>

          {/* Additional Resources */}
          <TouchableOpacity
            style={[styles.menuItem, { marginBottom: 32 }]}
            activeOpacity={0.7}
            onPress={() => router.push("/settings/additionalResourcesView")}
          >
            <Ionicons name="archive-outline" size={24} color={SUBTEXT_COLOR} style={styles.menuIcon} />
            <View style={styles.menuTextBlock}>
              <Text style={styles.menuTitle}>Additional Resources</Text>
              <Text style={styles.menuDescription}>
                Delve into the satellite database in more depth, delete satellites, or change the multiple query flags in your own bidding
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
            await resetAndShowTables(db);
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
    width: "92%", // keeps all content away from edges
    alignSelf: "center",
    flex: 1,
    justifyContent: "flex-start",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 24,
    marginTop: 8,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  menuSection: {
    marginBottom: 16,
    marginTop: 10,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "transparent",
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  menuIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  menuTextBlock: {
    flex: 1,
    marginRight: 8,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 2,
  },
  menuDescription: {
    color: SUBTEXT_COLOR,
    fontSize: 13,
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
   headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
    width: "100%",
  },
  logo: {
    width: 32,
    height: 32,
    resizeMode: "contain",
    marginRight: 10,
  },
});