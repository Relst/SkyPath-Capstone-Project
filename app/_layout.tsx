import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import {Suspense, useEffect, useState} from 'react';
import {DATABASE_NAME, initSQLiteDatabase} from "@/DB/Drizzle-Provider";
import { ActivityIndicator } from 'react-native';
import {SQLiteDatabase, SQLiteProvider} from 'expo-sqlite';
import {VerifySuccess} from "@/Errors/error-handlers";
export const NUMBER_OF_SINGULAR_SATELLITE_REFRESHES = 5;
export const NUMBER_OF_BULK_SATELLITE_REFRESHES = 5;


export default function RootLayout() {
    const colorScheme = useColorScheme();
    const [loaded] = useFonts({
        SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    });


    const ProviderInitialisation = async (db: SQLiteDatabase) => {
      initSQLiteDatabase(db).then(result => VerifySuccess(result));
    }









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
            useSuspense>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                <Stack>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="+not-found" />
                </Stack>
                <StatusBar style="auto" />
            </ThemeProvider>
        </SQLiteProvider>
      </Suspense>
  );
}
