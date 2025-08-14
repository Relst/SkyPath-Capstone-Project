import { Tabs } from 'expo-router';
import React, {useEffect} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {queryAndSaveSatellites} from '../../services/ApiQuery';


import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  useEffect(() => {
    async function initSatellites() {
      try {
        const keys = await AsyncStorage.getAllKeys();
        const satKeys = keys.filter(k => k.startsWith('satellite:'));
        if (satKeys.length === 0) {
          console.log('No satellites found in storage, fetching from Celestrak...');
          await queryAndSaveSatellites();
        } else {
          console.log('Satellites already stored, skipping fetch.');
          const satData = await AsyncStorage.multiGet(satKeys);

        satData.forEach(([key, value]) => {
          if (value) {
            const sat = JSON.parse(value);
            console.log(`ID: ${sat.id}, Name: ${sat.name}`);
            console.log(`Line1: ${sat.line1}`);
            console.log(`Line2: ${sat.line2}`);
          }
        });

        }
      } catch (err) {
        console.error('Error initializing satellites:', err);
      }
    }
    initSatellites();
  }, []);


  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: 'absolute',
          },
          default: {},
        }),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="paperplane.fill" color={color} />,
        }}
      />
        <Tabs.Screen
        name="satellite"
        options={{
          title: 'Satellite',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="laser.burst" color={color} />,
        }}
      />
    </Tabs>
  );
}
