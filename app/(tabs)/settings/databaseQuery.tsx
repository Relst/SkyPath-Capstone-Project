import BulkActionModal from "@/app/modals/queryModal";
import SatelliteTable from "@/components/SatelliteQueryTable";
import SearchBar from "@/components/SearchBar";
import { DatabaseChangeNotifier, getAllSatellites, updateSatellites } from "@/services/dbService";
import { Satellite } from "@/types/satellite";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import React, { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function QuerySatellites() {
  const router = useRouter();
  const [satellites, setSatellites] = useState<Satellite[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [modalVisible, setModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        const data = await getAllSatellites();
        setSatellites(data);
      };
      fetchData();
      const unsubscribe = DatabaseChangeNotifier.getInstance().subscribe(fetchData);
      return () => unsubscribe();
    }, [])
  );

  const filteredSatellites = satellites.filter(s => s.noradId.toString().includes(search) || s.name.toLowerCase().includes(search.toLowerCase()));

  const toggleSelection = useCallback((id: number) => {
    setSelected(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    const filteredIds = filteredSatellites.map(s => s.noradId);
    const allSelected = filteredIds.every(id => selected.has(id));
    setSelected(prev => {
      const newSet = new Set(prev);
      filteredIds.forEach(id => allSelected ? newSet.delete(id) : newSet.add(id));
      return newSet;
    });
  }, [filteredSatellites, selected]);


  const applyBulkAction = async (setToQuery: boolean) => {
    const toUpdate = satellites.filter(s => selected.has(s.noradId)).map(s => ({ ...s, wishToQuery: setToQuery ? 1 : 0 }));
    await updateSatellites(toUpdate);
    setSelected(new Set());
    setModalVisible(false);
  };
  console.log(selected.size)

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Query Satellites</Text>
      </View>

      <SearchBar value={search} onChangeText={setSearch} />

      <SatelliteTable
        satellites={filteredSatellites}
        selected={selected}
        toggleSelection={toggleSelection}
        toggleSelectAll={toggleSelectAll}
      />

      {selected.size > 0 && (
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={styles.changeButton}
          onPress={() => setModalVisible(true)} // <-- triggers modal
        >
          <Text style={styles.changeButtonText}>
            Change ({selected.size} selected)
          </Text>
        </TouchableOpacity>
      </View>
    )}

    <BulkActionModal
      visible={modalVisible}          // <-- controlled by state
      onClose={() => setModalVisible(false)}
      onConfirm={applyBulkAction}     // <-- applies bulk action
    />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", alignItems: "center", padding: 16, backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#e9ecef" },
  backText: { color: "#007AFF", fontSize: 16, fontWeight: "600" },
  title: { fontSize: 18, fontWeight: "700", marginLeft: 12 },
  actionContainer: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  changeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  changeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },

});
