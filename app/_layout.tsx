import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import * as FileSystem from "expo-file-system/legacy";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { Suspense, useEffect } from "react";
import "react-native-reanimated";

import { DATABASE_NAME, initSQLiteDatabase } from "@/DB/Drizzle-Provider";
import { VerifySuccess } from "@/Errors/error-handlers";
import { useColorScheme } from "@/hooks/useColorScheme";
import { SQLiteDatabase, SQLiteProvider } from "expo-sqlite";

import { ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {RunStartupLogic} from "@/services/initService";
export const NUMBER_OF_SINGULAR_SATELLITE_REFRESHES = 5;
export const NUMBER_OF_BULK_SATELLITE_REFRESHES = 5;

export async function ProviderInitialisation(db: SQLiteDatabase) {
  initSQLiteDatabase(db).then((result) => VerifySuccess(result));
  await RunStartupLogic();
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  useEffect(() => {
    AsyncStorage.clear().then(
        () => console.log("AsyncStorage cleared for development purposes.")
    );

  }, []);

  console.log("Document Directory Path:", FileSystem.documentDirectory);
  useEffect(() => {
    if (loaded) {
      SplashScreen.hide();
    }
  }, [loaded]);
  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <Suspense fallback={<ActivityIndicator />}>
      <SQLiteProvider
        databaseName={DATABASE_NAME}
        options={{ enableChangeListener: true }}
        onInit={ProviderInitialisation}
        useSuspense
      >
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="satelliteDetails"
              options={{ headerShown: false }}
            />
            {/* Added this line for the Favourites screen */}
            <Stack.Screen name="favourites" options={{ headerShown: false }} />
            <Stack.Screen name="SavedPasses" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
