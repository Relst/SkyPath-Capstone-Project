import { SatelliteInfo } from '@/components/SatelliteInfo';
import { SatellitePasses } from '@/components/SatellitePasses';
import { SatellitePassViewField } from '@/components/SatellitePassViewField';
import { useSatelliteTracking } from '@/hooks/useSatelliteTracking';
import { computeSatellitePassesForSatellite } from '@/services/satellitePassService';
import { getSettings } from "@/services/settingServices";
import { SatellitePass } from '@/types/satellite';
import { Picker } from '@react-native-picker/picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import {DEFAULT_USER_SETTINGS, USER_SETTINGS} from "@/types/Settings";
import {useDrizzleDB} from "@/DB/Drizzle-Provider";

export const navigationOptions = {
  headerShown: false,
};

export default function SatelliteDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const noradId = parseInt(id, 10);
  const { satelliteData, loading } = useSatelliteTracking(noradId);
  
  const [passes, setPasses] = useState<SatellitePass[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [viewingPassId, setViewingPassId] = useState<number>(0); // 0 = none selected
  const [showPicker, setShowPicker] = useState(false);
  const [settings, setSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);
  const [foundPassCount, setFoundPassCount] = useState(0);
  const db = useDrizzleDB();

  // Load satellite passes
  useEffect(() => {
    async function loadPasses() {
      setCalculating(true);
      const settings = await getSettings();
      setSettings(settings);
      const daysLookAhead = (settings).DAYS_TO_LOOK_AHEAD;
      const computed = await computeSatellitePassesForSatellite(
          db,
          noradId,
          daysLookAhead,
          (count) => setFoundPassCount(count)  // Progress callback
      );
      setPasses(computed);
      if (computed.length > 0) {
          const now = new Date();
          const firstUpcomingIndex = computed.findIndex(pass => new Date(pass.aos) > now);
          // If all passes are in the past, fallback to the first pass
          setViewingPassId(firstUpcomingIndex !== -1 ? firstUpcomingIndex + 1 : 1);
      }
      setCalculating(false);
    }
    loadPasses();
  }, [noradId]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  if (!satelliteData?.name) return <Text style={{ flex: 1 }}>Satellite not found</Text>;

  const currentPass = passes[viewingPassId - 1]; // 1-indexed

  return (
    <ScrollView style={{ flex: 1, padding: 0, backgroundColor: '#1B263B' }}>
      {/* Back Button */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: 'absolute',
          top: 40,
          left: 16,
          zIndex: 10,
          backgroundColor: '#202a3c',
          borderRadius: 8,
          paddingVertical: 6,
          paddingHorizontal: 14,
        }}
      >
        <Text style={{ color: '#bfc8e6', fontWeight: '600', fontSize: 16 }}>← Back</Text>
      </TouchableOpacity>

      <View style={{ paddingTop: 84, paddingBottom: 12 }}>
        <Text
          style={{
            fontSize: 24,
            fontWeight: 'bold',
            textAlign: 'center',
            color: '#fff',
            marginBottom: 4,
          }}
        >
          {satelliteData.name}
        </Text>
        <Text
          style={{
            fontSize: 15,
            textAlign: 'center',
            color: '#bfc8e6',
            fontWeight: '600',
            marginBottom: 2,
          }}
        >
          Norad ID: {satelliteData.noradId}
        </Text>
      </View>

      {/* Render SatellitePassViewField only if current pass and TLE exist */}
      {currentPass && satelliteData && (
        <View style={{ marginLeft: 16, marginRight: 16 }}>
          <SatellitePassViewField
            ViewingPassId={viewingPassId}
            start={new Date(currentPass.aos)}
            end={new Date(currentPass.los)}
            tle1={satelliteData.tle1}
            tle2={satelliteData.tle2}
            resolution={20}
          />
        </View>
      )}

      {/* Pass navigation */}
      {passes.length > 0 && (
        <View style={{ alignItems: "center", marginVertical: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <TouchableOpacity
              disabled={viewingPassId <= 1}
              onPress={() => setViewingPassId(viewingPassId - 1)}
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId > 1 ? "#26334d" : "#232d44",
              }}
            >
              <Text style={{ color: "#bfc8e6", fontWeight: "600" }}>◀ Prev</Text>
            </TouchableOpacity>

            <Text style={{
              fontSize: 16,
              color: "#bfc8e6",
              fontWeight: "600",
            }}>
              {`Pass ${viewingPassId} of ${passes.length}`}
            </Text>

            <TouchableOpacity
              disabled={viewingPassId >= passes.length}
              onPress={() => setViewingPassId(viewingPassId + 1)}
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId < passes.length ? "#26334d" : "#232d44",
              }}
            >
              <Text style={{ color: "#bfc8e6", fontWeight: "600" }}>Next ▶</Text>
            </TouchableOpacity>
          </View>

          {/* Dropdown to jump to a pass */}
          <View
            style={{
              borderWidth: 1,
              borderColor: "#26334d",
              borderRadius: 6,
              width: "80%",
              backgroundColor: "#202a3c",
            }}
          >
            <TouchableOpacity
              onPress={() => setShowPicker(true)}
              style={{
                padding: 12,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text style={{
                fontSize: 16,
                color: "#fff",
                fontWeight: "600",
              }}>
                {`Pass ${viewingPassId}: ${new Date(passes[viewingPassId - 1].aos).toLocaleTimeString()} → ${new Date(passes[viewingPassId - 1].los).toLocaleTimeString()}`}
              </Text>
            </TouchableOpacity>
            {showPicker && (
              <Picker
                selectedValue={viewingPassId}
                onValueChange={(value) => {
                  setViewingPassId(value);
                  setShowPicker(false);
                }}
                style={{
                  color: "#fff",
                  backgroundColor: "#202a3c",
                }}
                itemStyle={{
                  color: "#bfc8e6",
                  fontWeight: "600",
                }}
              >
                {passes.map((pass, index) => (
                  <Picker.Item
                    key={index}
                    label={`Pass ${index + 1}: ${new Date(pass.aos).toLocaleTimeString()} → ${new Date(pass.los).toLocaleTimeString()}`}
                    value={index + 1}
                    color="#bfc8e6"
                  />
                ))}
              </Picker>
            )}
          </View>
        </View>
      )}

      {/* Fallback if no passes */}
      {passes.length === 0 && !calculating && (
        <Text style={{
          textAlign: 'center',
          marginTop: 16,
          color: "#bfc8e6",
          fontStyle: "italic",
        }}>
          No upcoming passes available
        </Text>
      )}
      <Text style={{fontSize: 24, fontWeight: 'bold', marginVertical: 18, color: '#fff', textAlign: 'center',}}>
        Live Satellite Info
      </Text>
      <SatelliteInfo data={satelliteData} />

      {/* List of passes */}
      <SatellitePasses
        passes={passes}
        minElevation={settings.MIN_ELEVATION}
        calculating={calculating}
        viewingPassId={viewingPassId}
        passesFound={foundPassCount}
      />
    </ScrollView>
  );
}
