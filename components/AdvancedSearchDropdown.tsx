import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { OWNERS } from "../types/CelestrakDatabaseTypes";

import { FontAwesome5 } from "@expo/vector-icons";
import { DropdownSelect } from "react-native-input-select";

export interface SearchFilters {
  launchSite?: string;
  owner?: string;
  objectType?: string;
  opsStatus?: string;
  orbitCenter?: string;
  orbitType?: string;
}

interface AdvancedSearchDropdownProps {
  isOpen: boolean;
  onToggle: () => void;
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onApplyFilters: () => void;
}

export default function AdvancedSearchDropdown({
  isOpen,
  onToggle,
  filters,
  onFiltersChange,
  onApplyFilters,
}: AdvancedSearchDropdownProps) {
  const handleFilterChange = (
    key: keyof SearchFilters,
    value: string | undefined
  ) => {
    onFiltersChange({
      ...filters,
      [key]: value === "" ? undefined : value,
    });
  };

  const clearAllFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== undefined && value !== ""
  );
  const filterCount = Object.values(filters).filter(
    (value) => value !== undefined && value !== ""
  ).length;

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
        {isOpen ? (
          <FontAwesome5 name="angle-up" size={18} color="#fff" />
        ) : (
          <FontAwesome5 name="angle-down" size={18} color="#fff" />
        )}
      </Pressable>

      {/* collapsible content here */}
      {isOpen && (
        <View style={styles.content}>
          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Owners Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Owner</Text>
              <DropdownSelect
                placeholder="Select a an owner..."
                options={OWNERS}
                selectedValue={filters.owner || ""}
                onValueChange={(value: any) =>
                  handleFilterChange("owner", value)
                }
                primaryColor="#007AFF"
                dropdownStyle={styles.dropdownStyles}
                dropdownIconStyle={{ top: "50%" }}
                //modalOptionsContainerStyle={styles.modalStyles}
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles,
                }}
                optionTextStyle={styles.optionTextStyles} // doesnt work
                optionTextNumberOfLines={2} // doesnt work
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true}
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search owners...",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle,
                }}
              />
            </View>
          </ScrollView>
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
  content: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  scrollContainer: {
    //maxHeight: 400,
    //borderColor: "#00f", // temp for testing bc inspector sucks ass
    //borderWidth: 5,
    padding: 0,
    //height: 50,
  },
  dropdownContainer: {
    // borderColor: "#F00", // temp
    // borderWidth: 5,
    //borderRadius: 8,
    //flex: 1,
    //alignSelf: "stretch",
    //alignItems: "flex-start",
    //paddingHorizontal: 10,
    paddingBottom: 0,
    //height: 80, // this fits the dropdown and label nicely, but the internal padding may be messing it up without this
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    //marginHorizontal: 12,
  },
  dropdownStyles: {
    borderColor: "#0f0", // temp
    borderWidth: 2,
    borderRadius: 8,
    marginTop: 5,
    minHeight: 40, // controls height of dropdown, idfk why it's minHeight, just height not work; 10 good
    paddingHorizontal: 12,
    paddingVertical: 10,
    //width: "95%",
    //marginHorizontal: 12,
    //alignSelf: "center", // has a mind of its own, needs alignSelf to center as flex on container doesn't work
    // flexDirection: "row",
    // alignItems: "center", // used padding on parent of parent instead
  },
  optionTextStyles: {
    fontSize: 20,
    color: "#333",
  },
  checkboxLabelStyle: {
    fontSize: 14,
    flex: 1,
    flexWrap: "wrap",
    width: "100%",
    maxHeight: 36, // roughly 2 lines at 18px line height
    lineHeight: 18,
    //textAlign: "left",
  },
  modalStyles: {
    paddingHorizontal: 0,
  },
  // optionTextStyles: { fontSize: 16 },
});
