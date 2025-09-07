// components/SatelliteViewTable.tsx
import { View, Text, FlatList, StyleSheet, Button } from "react-native";
import { Satellite } from "@/types/satellite";
import { memo } from "react";

interface Props {
  satellites: Satellite[];
  onView: (satellite: Satellite) => void;
}

function SatelliteViewTable({ satellites, onView }: Props) {
  return (
    <>
      <View style={styles.headerRow}>
        <Text style={[styles.cell, { flex: 1 }]}>NORAD ID</Text>
        <Text style={[styles.cell, { flex: 2 }]}>Name</Text>
        <Text style={[styles.cell, { flex: 1 }]}>View</Text>
      </View>

      <FlatList
        data={satellites}
        keyExtractor={(item) => item.noradId.toString()}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={[styles.cell, { flex: 1 }]}>{item.noradId}</Text>
            <Text style={[styles.cell, { flex: 2 }]}>{item.name}</Text>
            <Button title="View" onPress={() => onView(item)} />
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", paddingVertical: 8, borderBottomWidth: 1 },
  row: { flexDirection: "row", paddingVertical: 8, borderBottomWidth: 0.5, alignItems: "center" },
  cell: { fontSize: 16 },
});

export default memo(SatelliteViewTable);
