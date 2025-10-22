import { baseNoradIds } from "@/app/(tabs)/settings";
import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { useDrizzleDB, useDrizzleWithMigrations } from "@/DB/Drizzle-Provider";
import { useAppBackgroundUpdater } from "@/hooks/useAppBackgroundUpdater";
import { useColorScheme } from "@/hooks/useColorScheme";
import { addBackFavouriteSatellites } from "@/services/favouriteSatellites";
import { DEFAULT_USER_SETTINGS } from "@/types/Settings";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Tabs, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";



export default function TabLayout() {
  const colorScheme = useColorScheme(); // light/dark mode
  const db = useDrizzleDB();
  const { success , error} = useDrizzleWithMigrations();
  const hasInitialized = useRef(false);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const backgroundUpdater = useAppBackgroundUpdater(setShowModal, success, setName);
  const router = useRouter();

  // Control modal visibility

    useEffect(() => {
        console.log("Errors", error, "|| Undefined == GOOD")
        if (error){
            alert(`Error occurred.\n Please Reset Application.\n${error.message}\n`);
        }
    }, [error]);


  useEffect(() =>{
      if (!backgroundUpdater.success) {
        return;
      }
      const initFavorites = async () => {
        try {
          const firstLaunch = await AsyncStorage.getItem("FirstEverLaunch");
          console.log("Is First Ever Launch", firstLaunch);


          if (firstLaunch == null) {
            await addBackFavouriteSatellites(baseNoradIds, db);
            await AsyncStorage.setItem("FirstEverLaunch", "false");
            await AsyncStorage.setItem("userSettings", JSON.stringify(DEFAULT_USER_SETTINGS));
            console.log("Default favorites initialized");

          }
        } catch (e) {
          console.error("Failed to initialize favorites:", e);
        }
      };

      initFavorites();
  }, [backgroundUpdater]);

  if (!success) {
  return null;
  }

  return (
    <>
      {/* RefreshApplicationModal handles all steps, validation, and batch progress internally */}
      <RefreshApplicationModal visible={showModal} message={name} />


      {/* Bottom Tabs */}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint, // active tab color
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarBackground: TabBarBackground,
          tabBarStyle: Platform.select({
            ios: { position: "relative"}, // overlay on iOS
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
