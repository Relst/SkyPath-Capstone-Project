// components/SatelliteTable.tsx
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from "react-native";
import Checkbox from "expo-checkbox";
import SatelliteRow from "./SatelliteRow";
import { Satellite } from "@/types/satellite";
import {memo, useState} from "react";

interface Props {
  satellites: Satellite[];
  selected: Set<number>;
  toggleSelection: (id: number) => void;
  toggleSelectAll: () => void;
}

function SatelliteTable({ satellites, selected, toggleSelection, toggleSelectAll }: Props) {
  const isAllSelected = satellites.length > 0 && satellites.every(s => selected.has(s.noradId));
  const PAGE_SIZE = 50;
  const [page, setPage] = useState(1);
  const paginatedSatellites = satellites.slice(0, PAGE_SIZE * page);
  return (
    <>
      <View style={styles.headerRow}>
        <Text style={[styles.headerCell, { flex: 1.2 }]}>NORAD ID</Text>
        <Text style={[styles.headerCell, { flex: 2.5 }]}>Name</Text>
        <Text style={[styles.headerCell, { flex: 1 }]}>Query</Text>
        <TouchableOpacity onPress={toggleSelectAll} style={styles.selectAllContainer} disabled={satellites.length === 0}>
          <Checkbox value={isAllSelected} onValueChange={toggleSelectAll} disabled={satellites.length === 0} />
          <Text style={styles.selectAllText}>All</Text>
        </TouchableOpacity>
      </View>

      <FlatList
          data={paginatedSatellites}
          keyExtractor={item => item.noradId.toString()}
          renderItem={({ item }) => (
            <SatelliteRow
              satellite={item}
              selected={selected.has(item.noradId)}
              onToggle={() => toggleSelection(item.noradId)}
            />
          )}
          onEndReached={() => setPage(prev => prev + 1)}
          onEndReachedThreshold={0.5} // triggers when near the end
          style={styles.list}
          showsVerticalScrollIndicator={false}
        />

    </>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#ffffff", borderTopWidth: 1, borderBottomWidth: 2, borderColor: "#e9ecef" },
  headerCell: { fontSize: 14, fontWeight: "700", color: "#495057", textTransform: "uppercase", letterSpacing: 0.5 },
  selectAllContainer: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  selectAllText: { marginLeft: 8, fontSize: 12, fontWeight: "600", color: "#495057", textTransform: "uppercase" },
  list: { flex: 1, backgroundColor: "#ffffff" },
});

export default memo(SatelliteTable);