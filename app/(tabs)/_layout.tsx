import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { fetchAndStoreAllSatellites, fetchAndStoreSatelliteCatalogue } from "@/DB/DatabaseMethods";
import { useDrizzleDB, useDrizzleWithMigrations } from "@/DB/Drizzle-Provider";
import { SatelliteCatalogue, Satellites } from "@/DB/schema";
import { useColorScheme } from "@/hooks/useColorScheme";
import { RunStartupLogic } from "@/services/initService";
import { getSettings } from "@/services/settingServices";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { desc } from "drizzle-orm";
import { Tabs, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import {fetchAndStoreAllSatellites, fetchAndStoreSatelliteCatalogue} from "@/DB/DatabaseMethods";
import {getSettings} from "@/services/settingServices";
import {desc} from "drizzle-orm";
import {useAppBackgroundUpdater} from "@/hooks/useAppBackgroundUpdater";

export default function TabLayout() {
  const colorScheme = useColorScheme(); // light/dark mode
  const db = useDrizzleDB();
  const { success , error} = useDrizzleWithMigrations();
  const hasInitialized = useRef(false);
  const [showModal, setShowModal] = useState(false);
  const backgroundUpdater = useAppBackgroundUpdater(setShowModal, success);
  const router = useRouter();



  // Control modal visibility

    useEffect(() => {
        console.log(error)
    }, [error]);


  useEffect(() => {
    if (!success) return;
  }, [success]);




  return (
    <>
      {/* RefreshApplicationModal handles all steps, validation, and batch progress internally */}
      <RefreshApplicationModal visible={showModal} message="Fetching data..." />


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
            tabBarIcon: ({ color }) => <Ionicons size={28} name="home" color={color} />,
          }}
        />
        <Tabs.Screen
          name="SatelliteCataloguePage"
          options={{
            title: "Catalogue Page",
            tabBarIcon: ({ color }) => <Ionicons size={28} name="file-tray-stacked" color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color }) => <Ionicons size={28} name="settings" color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}
