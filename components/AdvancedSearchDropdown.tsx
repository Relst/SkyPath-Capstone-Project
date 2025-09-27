import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface AdvancedSearchDropdownProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function AdvancedSearchDropdown({
  isOpen,
  onToggle,
}: AdvancedSearchDropdownProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.toggleButton,
          pressed && styles.toggleButtonPressed,
        ]}
        onPress={onToggle}
      >
        <Text style={styles.toggleText}>Advanced Search</Text>
        <FontAwesome5 name="plus" size={16} color="#fff" />
      </Pressable>

      {/* collapsible content here */}
      {isOpen && (
        <View>
          <Text>launch sites</Text>
          <Text>ops status</Text>
          <Text>object type</Text>
          <Text>yadda yadda</Text>
          <Text>yadda yadda yadda</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  toggleText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  toggleButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    // backgroundColor: "#007AFF",
    // paddingVertical: 8,
    // paddingHorizontal: 12,
    // borderRadius: 8,
  },
  toggleButtonPressed: {
    opacity: 0.6,
  },
});
