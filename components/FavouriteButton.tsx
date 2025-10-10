import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, ViewStyle } from "react-native";

interface FavouriteButtonProps {
  noradCatId: number;
  isFavourite: boolean;
  onToggle: (noradCatId: number) => void;
  style?: ViewStyle;
}

export default function FavouriteButton({
  noradCatId,
  isFavourite,
  onToggle,
  style,
}: FavouriteButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.favouriteButton, style]}
      onPress={() => onToggle(noradCatId)}
      activeOpacity={0.5}
    >
      <Ionicons
        name={isFavourite ? "star" : "star-outline"}
        size={24}
        color={isFavourite ? "#FCA311" : "#AAAAAA"}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  favouriteButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
});
