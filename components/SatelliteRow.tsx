// components/SatelliteRow.tsx
import { View, Text, StyleSheet } from "react-native";
import Checkbox from "expo-checkbox";
import { Satellite } from "@/types/satellite";
import {memo} from "react";

interface Props {
  satellite: Satellite;
  selected: boolean;
  onToggle: () => void;
}

function SatelliteRow({ satellite, selected, onToggle }: Props) {
  return (
    <View style={styles.row}>
      <Text style={[styles.cell, { flex: 1.2 }]}>{satellite.noradId}</Text>
      <Text style={[styles.cell, { flex: 2.5 }]} numberOfLines={2}>
        {satellite.name}
      </Text>
      <Text
        style={[
          styles.queryStatus,
          satellite.wishToQuery === 1 ? styles.queryEnabled : styles.queryDisabled
        ]}
      >
        {satellite.wishToQuery === 1 ? "Yes" : "No"}
      </Text>
      <View style={styles.checkboxContainer}>
        <Checkbox value={selected} onValueChange={onToggle} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f8f9fa",
    backgroundColor: "#ffffff",
  },
  cell: { fontSize: 15, color: "#212529" },
  queryStatus: {
    fontSize: 13,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    textAlign: "center",
    overflow: "hidden",
    flex: 1,
  },
  queryEnabled: { backgroundColor: "#d4edda", color: "#155724" },
  queryDisabled: { backgroundColor: "#f8d7da", color: "#721c24" },
  checkboxContainer: { flex: 1, alignItems: "center" },
});

export default memo(SatelliteRow)