import { SafeAreaView, TouchableOpacity, Text, StyleSheet } from "react-native";
import { useState, useCallback } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { DatabaseChangeNotifier, getAllSatellites } from "@/services/dbService";
import { Satellite } from "@/types/satellite";
import SearchBar from "@/components/SearchBar";
import SatelliteViewTable from "@/components/SatelliteViewTable";
import SatelliteDetailModal from "@/app/modals/databaseViewModal";
import {useDrizzleDB} from "@/DB/Drizzle-Provider";
import {Satellites, SatelliteType} from "@/DB/schema";

export default function ViewSatellites() {
  const router = useRouter();
  const [satellites, setSatellites] = useState<SatelliteType[]>([]);
  const [search, setSearch] = useState("");
  const [selectedSatellite, setSelectedSatellite] = useState<SatelliteType | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const db = useDrizzleDB();

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        try {
          const satelliteData = db.select().from(Satellites).all()
          setSatellites(satelliteData);
        } catch (error) {
          console.error("Error fetching satellites:", error);
        }
      };
      loadData();
      const unsubscribe = DatabaseChangeNotifier.getInstance().subscribe(loadData);
      return () => unsubscribe();
    }, [])
  );

  const filtered = satellites.filter(
    s =>
      s.noradId.toString().includes(search) ||
      s.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleView = useCallback((satellite: SatelliteType) => {
    setSelectedSatellite(satellite);
    setModalVisible(true);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <SearchBar value={search} onChangeText={setSearch} />

      <SatelliteViewTable satellites={filtered} onView={handleView} />

      <SatelliteDetailModal
        visible={modalVisible}
        satellite={selectedSatellite}
        onClose={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  backButton: { marginBottom: 16 },
  backText: { color: "blue", fontWeight: "bold" },
});
