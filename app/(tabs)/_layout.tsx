import { Tabs } from 'expo-router';
import React, {useEffect, useState} from 'react';
import { Platform } from 'react-native';
import { Stack } from "expo-router";
import { initApp } from '@/services/initService';




import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {

        await initApp();
      setReady(true);

    };
    bootstrap();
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
        <Tabs.Screen
        name="CelestrakView"
        options={{
          title: 'CelestrakView',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="point.3.connected.trianglepath.dotted" color={color} />,
        }}
      />

    </Tabs>
  );
}
