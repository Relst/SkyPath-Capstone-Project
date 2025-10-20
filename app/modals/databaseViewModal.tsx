// components/SatelliteDetailModal.tsx
import { Satellite } from "@/types/satellite";
import React, { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface Props {
  visible: boolean;
  satellite: Satellite | null;
  onClose: () => void;
}

export default function SatelliteDetailModal({ visible, satellite, onClose }: Props) {
  if (!satellite) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Satellite Details</Text>
          <ScrollView style={{ marginTop: 12 }}>
            {Object.entries(satellite).map(([key, value]) => {
              let displayValue = value;
              // If the value looks like a timestamp (number) and key contains 'time' or 'date', format it
              if (key.toLowerCase().includes("lastupdated") && typeof value === "number") {
                // If the number seems like seconds (10 digits) or milliseconds (13 digits)
                const isSeconds = value.toString().length === 10;
                const date = new Date(isSeconds ? value * 1000 : value);
                displayValue = date.toLocaleString(); // formats to local readable string
              }

              return (
                <View key={key} style={styles.row}>
                  <Text style={styles.key}>{key}:</Text>
                  <Text style={styles.value}>{String(displayValue)}</Text>
                </View>
              );
            })}

          </ScrollView>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 20,
    width: "85%",
    maxHeight: "80%",
  },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 12 },
  row: { flexDirection: "row", marginBottom: 8 },
  key: { fontWeight: "600", flex: 1 },
  value: { flex: 2 },
  closeButton: {
    marginTop: 16,
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  closeText: { color: "white", fontWeight: "700", fontSize: 16 },
});
