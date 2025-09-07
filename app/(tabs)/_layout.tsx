import { Tabs } from 'expo-router';
import React, {useEffect, useRef, useState} from 'react';
import {Alert, Platform, SafeAreaView} from 'react-native';
import { initApp } from '@/services/initService';
import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import {} from '@/app/modals/initialisationModal'
import {satellitesIdToQuery} from "@/services/dbService";
import {refreshSatellitesIfNeeded, updateSimultaneous} from "@/services/satelliteServices";
import AsyncStorage from "@react-native-async-storage/async-storage";


interface InitializationState {
  ready: boolean;
  appInitialized: boolean;
  hasRunInitialDataLoad: boolean;
  showQueryModal: boolean;
  modalStep: 'selection' | 'confirmAll' | 'specificInput' | 'confirmSpecific' | 'loading';
  modalLoading: boolean;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const hasInitialized = useRef(false);
  const [ready, setReady] = useState(false);

  const [state, setState] = useState<InitializationState>({
    ready: false,
    appInitialized: false,
    hasRunInitialDataLoad: false,
    showQueryModal: false,
    modalStep: 'selection',
    modalLoading: false,
  });

  // Bootstrap the app
  useEffect(() => {
    const bootstrap = async () => {
      if (hasInitialized.current) return;
      hasInitialized.current = true;

      try {
        console.log('Initializing app...');
        const status = await initApp();

        setState(prev => ({
          ...prev,
          ready: true,
          appInitialized: status,
        }));

        if (status) {
          await checkSatellitesToQuery();
        }
      } catch (error) {
        console.error('App initialization failed:', error);
        Alert.alert(
          'Initialization Error',
          'Failed to initialize the app. Please restart the application.',
          [{ text: 'OK' }]
        );
        setState(prev => ({ ...prev, ready: true }));
      }
    };

    bootstrap();
  }, []);

  const checkSatellitesToQuery = async () => {
    try {
      const ids = await satellitesIdToQuery();
      console.log(`Satellites to query: ${ids.length} found`);

      if (ids.length === 0) {
        setState(prev => ({
          ...prev,
          showQueryModal: true,
          modalStep: 'selection',
        }));
        await performDataLoad(ids)
      } else {
        console.log(`Found ${ids.length} satellites to query, proceeding with data load...`);
        await performDataLoad(ids);
      }
    } catch (error) {
      console.error('Error checking satellites to query:', error);
      Alert.alert(
        'Database Error',
        'Failed to check satellite data. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const performDataLoad = async (satelliteValue: number[] | string) => {
  if (state.hasRunInitialDataLoad) return;

  try {
    // Show loading modal
    setState(prev => ({
      ...prev,
      showQueryModal: true,
      modalStep: 'loading',
      modalLoading: true,
    }));

    console.log(`Loading data for ${Array.isArray(satelliteValue) ? satelliteValue.length : 'all'} satellites...`);


    console.log('Initial data load completed successfully');

    setState(prev => ({
      ...prev,
      hasRunInitialDataLoad: true,
      showQueryModal: false,
      modalLoading: false,
      modalStep: 'selection',
    }));

  } catch (error) {
    console.error('Data loading failed:', error);
    Alert.alert(
      'Data Load Error',
      'Failed to load satellite data. You can try refreshing from the satellite list.',
      [{ text: 'OK' }]
    );

    setState(prev => ({
      ...prev,
      modalLoading: false,
      modalStep: 'selection',
    }));
  }
};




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
        name="satellite"
        options={{
          title: 'Satellite',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="laser.burst" color={color} />,
        }}
      />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color }) => (
              <IconSymbol size={28} name="gearshape.fill" color={color} />
            ),
            headerShown: false, // hide header so Settings manages its own
          }}
        />

    </Tabs>
  );
}
