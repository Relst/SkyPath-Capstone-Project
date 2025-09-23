import {router, Stack} from 'expo-router';
import { SelectedSatellitesProvider } from './SelectedSatellitesContext';
import {TouchableOpacity, Text} from "react-native";

export default function SatelliteSearchLayout() {
  return (
    <SelectedSatellitesProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SatelliteSearchPage" />
        <Stack.Screen
          name="SatelliteSelectionPage"
          options={{
            title: 'Selection Cart',
            headerShown: true,
            presentation: 'modal',
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.replace("/SatelliteSearch/SatelliteSearchPage")}>
                <Text style={{ paddingHorizontal: 16, color: '#007AFF', fontWeight: '1000', fontSize : '20' }}>Back</Text>
              </TouchableOpacity>
            ),
            gestureEnabled: true, // disable swipe back if needed
          }}
        />

        <Stack.Screen name="SatelliteResultPage" />
      </Stack>
    </SelectedSatellitesProvider>
  );
}
