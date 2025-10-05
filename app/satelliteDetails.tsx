import { ScrollView, ActivityIndicator, Text, View, TouchableOpacity } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSatelliteTracking } from '@/hooks/useSatelliteTracking';
import { SatelliteInfo } from '@/components/SatelliteInfo';
import { SatellitePasses } from '@/components/SatellitePasses';
import { SatellitePassViewField } from '@/components/SatellitePassViewField';
import { computeSatellitePassesForSatellite } from '@/services/satellitePassService';
import { useEffect, useState } from 'react';
import { SatellitePass } from '@/types/satellite';
import { Picker } from '@react-native-picker/picker';
import {getSettings} from "@/services/settingServices";

export default function SatelliteDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const noradId = parseInt(id, 10);
  const { satelliteData, loading } = useSatelliteTracking(noradId);

  const [passes, setPasses] = useState<SatellitePass[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [viewingPassId, setViewingPassId] = useState<number>(0); // 0 = none selected
  const minElevation = 10;

  // Load satellite passes
  useEffect(() => {
    async function loadPasses() {
      setCalculating(true);
      const daysLookAhead = (await getSettings()).DAYS_TO_LOOK_AHEAD;
      const computed = await computeSatellitePassesForSatellite(noradId, minElevation, daysLookAhead);
      setPasses(computed);
      if (computed.length > 0) setViewingPassId(1); // auto-select first pass
      setCalculating(false);
    }
    loadPasses();
  }, [noradId]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  if (!satelliteData?.name) return <Text style={{ flex: 1 }}>Satellite not found</Text>;

  const currentPass = passes[viewingPassId - 1]; // 1-indexed

  return (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 16 }}>
        {satelliteData.name}
      </Text>

      {/* Render SatellitePassViewField only if current pass and TLE exist */}
      {currentPass && satelliteData && (
        <View style={{ marginTop: 16 }}>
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
        <View style={{ alignItems: "center", marginVertical: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <TouchableOpacity
              disabled={viewingPassId <= 1}
              onPress={() => setViewingPassId(viewingPassId - 1)}
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId > 1 ? "blue" : "lightgray",
              }}
            >
              <Text style={{ color: "white" }}>◀ Prev</Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 16 }}>
              {`Pass ${viewingPassId} of ${passes.length}`}
            </Text>

            <TouchableOpacity
              disabled={viewingPassId >= passes.length}
              onPress={() => setViewingPassId(viewingPassId + 1)}
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId < passes.length ? "blue" : "lightgray",
              }}
            >
              <Text style={{ color: "white" }}>Next ▶</Text>
            </TouchableOpacity>
          </View>

          {/* Dropdown to jump to a pass */}
          <View
            style={{
              borderWidth: 1,
              borderColor: "gray",
              borderRadius: 6,
              width: "80%",
              backgroundColor: "white",
            }}
          >
            <Picker
              selectedValue={viewingPassId}
              onValueChange={(value) => setViewingPassId(value)}
            >
              {passes.map((pass, index) => (
                <Picker.Item
                  key={index}
                  label={`Pass ${index + 1}: ${new Date(pass.aos).toLocaleTimeString()} → ${new Date(pass.los).toLocaleTimeString()}`}
                  value={index + 1}
                />
              ))}
            </Picker>
          </View>
        </View>
      )}


      {/* Fallback if no passes */}
      {passes.length === 0 && !calculating && (
        <Text style={{ textAlign: 'center', marginTop: 16 }}>No upcoming passes available</Text>
      )}

      <SatelliteInfo data={satelliteData} />
      {calculating && <ActivityIndicator size="small" />}

      {/* List of passes */}
      <SatellitePasses passes={passes} minElevation={minElevation} calculating = {calculating} />


    </ScrollView>
  );
}
