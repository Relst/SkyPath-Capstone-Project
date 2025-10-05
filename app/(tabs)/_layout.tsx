import {Tabs, useRouter} from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { HapticTab } from "@/components/HapticTab";
import { IconSymbol } from "@/components/ui/IconSymbol";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useDrizzleDB, useDrizzleWithMigrations } from "@/DB/Drizzle-Provider";
import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import {SatelliteCatalogue, Satellites} from "@/DB/schema";
import {RunStartupLogic} from "@/services/initService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {fetchAndStoreAllSatellites, fetchAndStoreSatelliteCatalogue} from "@/DB/DatabaseMethods";
import {getSettings} from "@/services/settingServices";
import {desc} from "drizzle-orm";

export default function TabLayout() {
  const colorScheme = useColorScheme(); // light/dark mode
  const db = useDrizzleDB();
  const { success , error} = useDrizzleWithMigrations();
  const hasInitialized = useRef(false);
  const router = useRouter();

  // Control modal visibility
  const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        console.log(error)

    }, [error]);


  useEffect(() => {
    if (!success || hasInitialized.current) return;
      hasInitialized.current = true;

      const initialize = async () => {
        await RunStartupLogic();

        const updateTimeStr = await AsyncStorage.getItem("SatCat_LastUpdated");
        const updateTime = updateTimeStr ? parseInt(updateTimeStr) : 0;

        const now = Date.now();
        const oneWeek = 7 * 24 * 60 * 60 * 1000;
        const numCatalogues = await db.$count(SatelliteCatalogue);
        const settings = await getSettings();

        if (now - updateTime > oneWeek ||  numCatalogues == 0) {
          const completed = await fetchAndStoreSatelliteCatalogue(db);
        }
        const numSatellites = await db.$count(Satellites)
        const oldestSatellite = db.select({ lastRequested: Satellites.lastRequested })
            .from(Satellites)
            .orderBy(desc(Satellites.lastRequested))
            .limit(1).get();
        console.log("stuff",oldestSatellite);
        console.log(
          `Now: ${new Date(now).toLocaleTimeString()}` +
          `, Oldest Satellite: ${oldestSatellite ? new Date(parseInt(oldestSatellite.lastRequested)).toLocaleTimeString() : "N/A"}` +
          `, Settings Time in hours: ${(settings.TIME_TO_UPDATE).toFixed(2)}`
        );

        if (
          numSatellites === 0 ||
          (oldestSatellite &&
            now - parseInt(oldestSatellite.lastRequested) > settings.TIME_TO_UPDATE * 60 * 60 * 1000)
        ) {
          console.log("Fetching and storing all satellites...");
          await fetchAndStoreAllSatellites(db);
          console.log("Fetch and store completed.");
        } else {
          console.log("No need to fetch satellites right now.");
        }
    };

      initialize();
  }, [success]);



  const onFirstApplicationOpen = async () => {
    try {
      const count = await db.$count(Satellites);
      console.log(count);
      console.log((await db.select().from(Satellites)).length);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      {/* RefreshApplicationModal handles all steps, validation, and batch progress internally */}
      <RefreshApplicationModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        colorScheme={colorScheme}
        router={router}
      />

      {/* Bottom Tabs */}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint, // active tab color
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarBackground: TabBarBackground,
          tabBarStyle: Platform.select({
            ios: { position: "absolute" }, // overlay on iOS
            default: {},
          }),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
          }}
        />
        <Tabs.Screen
          name="SatelliteCataloguePage"
          options={{
            title: "Catalogue Page",
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="laser.burst" color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="gearshape.fill" color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}
