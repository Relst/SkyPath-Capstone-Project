import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { useSelectedSatellites } from "@/app/SatelliteSearch/SelectedSatellitesContext";
import { getSatellitesDetailsByNoradIds } from "@/DB/DatabaseMethods";
import type { SatelliteCatalogueType } from "@/DB/schema";

export default function SatelliteSelectionPage() {
  const db = useDrizzleDB();
  const { selected, remove, clear, count } = useSelectedSatellites();
  const [satelliteDetails, setSatelliteDetails] = useState<SatelliteCatalogueType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSatelliteDetails = async () => {
      if (selected.length === 0) {
        setSatelliteDetails([]);
        setLoading(false);
        return;
      }
      try {
        const details = await getSatellitesDetailsByNoradIds(db, selected);
        setSatelliteDetails(details);
      } catch (error) {
        console.error("Failed to load satellite details:", error);
      } finally {
        setLoading(false);
      }
    };
    loadSatelliteDetails();
  }, [selected]);

  const handleClearAll = () => {
    Alert.alert(
      "Clear All Satellites",
      "Are you sure you want to remove all satellites from your selection?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear All", style: "destructive", onPress: clear }
      ]
    );
  };

  const handleFinalizeQuery = () => {
    if (count === 0) {
      Alert.alert("No Selection", "Please select at least one satellite before finalizing.");
      return;
    }
    router.push("/SatelliteSearch/SatelliteResultPage");
  };

  if (loading) return <View style={styles.container}><Text>Loading satellites...</Text></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Selected Satellites ({count})</Text>
      </View>

      <ScrollView style={styles.content}>
        {satelliteDetails.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No satellites selected</Text>
          </View>
        ) : (
          satelliteDetails.map((sat) => (
            <TouchableOpacity
              key={sat.noradCatId}
              style={styles.satelliteItem}
              onPress={() => remove(sat.noradCatId)}
            >
              <View style={styles.satelliteInfo}>
                <Text style={styles.satelliteName}>{sat.objectName}</Text>
                <Text style={styles.satelliteDetails}>NORAD: {sat.noradCatId}</Text>
                <Text style={styles.satelliteDetails}>Type: {sat.objectType}</Text>
              </View>
              <Text style={styles.removeText}>Tap to remove</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {count > 0 && (
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.clearButton} onPress={handleClearAll}>
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.finalizeButton} onPress={handleFinalizeQuery}>
            <Text style={styles.finalizeButtonText}>Finalize Query ({count})</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, backgroundColor: "white" },
  headerText: { fontSize: 20, fontWeight: "bold" },
  backButton: { padding: 8 },
  backButtonText: { color: "#007AFF", fontWeight: "600" },
  content: { flex: 1, padding: 8 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  emptyText: { fontSize: 18, color: "#666", fontWeight: "600" },
  satelliteItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "white", borderRadius: 8, padding: 16, marginBottom: 8 },
  satelliteInfo: {},
  satelliteName: { fontSize: 16, fontWeight: "600" },
  satelliteDetails: { fontSize: 14, color: "#666" },
  removeText: { color: "#FF3B30", fontWeight: "500", fontSize: 12 },
  bottomActions: { flexDirection: "row", padding: 16, gap: 12, backgroundColor: "white" },
  clearButton: { flex: 1, backgroundColor: "#FF3B30", padding: 16, borderRadius: 8, alignItems: "center" },
  clearButtonText: { color: "white", fontWeight: "600" },
  finalizeButton: { flex: 2, backgroundColor: "#34C759", padding: 16, borderRadius: 8, alignItems: "center" },
  finalizeButtonText: { color: "white", fontWeight: "600" },
});
