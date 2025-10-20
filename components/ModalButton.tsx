import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from "react-native";

type ModalButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle | ViewStyle[]; // <-- Add this
};

export function ModalButton({ label, onPress, variant = "primary", disabled = false, loading = false, style }: ModalButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        variant === "primary"
          ? { backgroundColor: pressed ? "#4CAF50" : "#1A2139" }
          : { backgroundColor: pressed ? "#555" : "#333" },
        (disabled || loading) && { backgroundColor: "#555" },
        style, // <-- merge custom styles here
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginVertical: 6,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  label: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
