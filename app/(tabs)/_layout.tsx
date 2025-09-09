import { Tabs } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform, Alert } from "react-native";
import { HapticTab } from "@/components/HapticTab";
import { IconSymbol } from "@/components/ui/IconSymbol";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { bootstrapApp, InitializationState, formatManualRefreshMessage } from "@/services/initService";
import InitialisationModal from "@/app/modals/initialisationModal";
import ResultModal, { ResultModalType } from "@/app/modals/ResultModal";
import { fetchAndStoreAllSatellites, fetchAndStoreSatellitesById } from "@/services/dbService";
import { refreshSatellitesIfNeeded } from "@/services/satelliteServices";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const hasInitialized = useRef(false);

  const [state, setState] = useState<InitializationState>({
    appInitialized: false,
    ready: false,
    showQueryModal: false,
    showResultModal: false,
    resultModalType: 'info',
    resultModalMessage: ''
  });

  useEffect(() => {
    bootstrapApp(state, setState, hasInitialized)
      .then(() => console.log('Application Bootstrapped'))
      .catch(err => console.error(err));
  }, []);

  // Async handlers for the initialization modal
  const handleQueryAll = async () => {
    try {
      const result = await fetchAndStoreAllSatellites();
      return result;
    } catch (err) {
      Alert.alert("Error", "Failed to fetch all satellites");
      throw err;
    }
  };

  const handleQueryByIds = async (ids: number[]) => {
    try {
      const result = await fetchAndStoreSatellitesById(ids);
      return result;
    } catch (err) {
      Alert.alert("Error", "Failed to fetch specific satellites");
      throw err;
    }
  };

  // Handle successful query completion from InitialisationModal
  const handleQueryComplete = (message: string, type: 'queryAll' | 'queryByIds') => {
    // Close initialization modal and show result modal
    setState(prev => ({
      ...prev,
      showQueryModal: false,
      ready: true, // Now the app is ready
      showResultModal: true,
      resultModalType: 'success',
      resultModalTitle: type === 'queryAll' ? 'All Satellites Loaded' : 'Satellites Loaded',
      resultModalMessage: message
    }));
  };

  const showResultModal = (
    message: string,
    type: ResultModalType = 'info',
    title?: string,
    dismissable: boolean = true
  ) => {
    setState(prev => ({
      ...prev,
      showResultModal: true,
      resultModalType: type,
      resultModalMessage: message,
      resultModalTitle: title
    }));
  };

  // Function to close result modal
  const hideResultModal = () => {
    setState(prev => ({
      ...prev,
      showResultModal: false,
      resultModalMessage: '',
      resultModalTitle: undefined
    }));
  };


  const handleManualRefresh = async () => {
    try {
      showResultModal("Refreshing satellite data...", "info", "Please Wait", false);

      const result = await refreshSatellitesIfNeeded();
      const message = formatManualRefreshMessage(result);

      showResultModal(message, "refresh", "Refresh Complete");

    } catch (error) {
      showResultModal(
        "Failed to refresh satellite data. Please check your internet connection and try again.",
        "error",
        "Refresh Failed"
      );
    }
  };

  return (
    <>
      {/* Initialization Modal - shown when database is empty */}
      <InitialisationModal
        visible={state.showQueryModal}
        onQueryAll={handleQueryAll}
        onQueryByIds={handleQueryByIds}
        onClose={() => setState(prev => ({ ...prev, showQueryModal: false }))}
        onQueryComplete={handleQueryComplete}
      />

      {/* Result Modal - shown for all result displays */}
      <ResultModal
        visible={state.showResultModal}
        title={state.resultModalTitle}
        message={state.resultModalMessage}
        type={state.resultModalType}
        onClose={hideResultModal}
      />

      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarBackground: TabBarBackground,
          tabBarStyle: Platform.select({
            ios: { position: "absolute" },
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
          name="satellite"
          options={{
            title: "Satellite",
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="laser.burst" color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="gearshape.fill" color={color} />,
            headerShown: false,
          }}
        />
      </Tabs>
    </>
  );
}