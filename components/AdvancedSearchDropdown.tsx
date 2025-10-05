import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  DATA_STATUS_CODES,
  LAUNCH_SITES,
  OBJECT_TYPES,
  OPS_STATUS,
  ORBIT_CENTERS,
  ORBIT_TYPES,
  OWNERS,
} from "../types/CelestrakDatabaseTypes";

import { FontAwesome5 } from "@expo/vector-icons";
import { DropdownSelect } from "react-native-input-select";

export interface SearchFilters {
  owner?: string;
  launchSite?: string;
  opsStatus?: string;
  objectType?: string;
  orbitCenter?: string;
  orbitType?: string;
  dataStatusCode?: string;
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
          <FontAwesome5 name="angle-up" size={18} color="#000" />
        ) : (
          <FontAwesome5 name="angle-down" size={18} color="#000" />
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
                options={OWNERS} // list of options to choose from
                selectedValue={filters.owner || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("owner", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select an owner"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search owners...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Owners Dropdown */}

            {/* Launch Site Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Launch Site</Text>
              <DropdownSelect
                options={LAUNCH_SITES} // list of options to choose from
                selectedValue={filters.launchSite || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("launchSite", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select a launch site"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search launch sites...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Launch Site Dropdown */}

            {/* Ops Status Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Ops Status</Text>
              <DropdownSelect
                options={OPS_STATUS} // list of options to choose from
                selectedValue={filters.opsStatus || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("opsStatus", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select an ops status"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search ops status...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Ops Status Dropdown */}

            {/* Object types Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Object types</Text>
              <DropdownSelect
                options={OBJECT_TYPES} // list of options to choose from
                selectedValue={filters.objectType || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("objectType", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select an object type"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search object types...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Object types Dropdown */}

            {/* Orbit Center Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Orbit Centers</Text>
              <DropdownSelect
                options={ORBIT_CENTERS} // list of options to choose from
                selectedValue={filters.orbitCenter || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("orbitCenter", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select an orbit center"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search orbit centers...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Orbit Center Dropdown */}

            {/* Orbit Type Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Orbit Types</Text>
              <DropdownSelect
                options={ORBIT_TYPES} // list of options to choose from
                selectedValue={filters.orbitType || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("orbitType", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select an orbit type"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search orbit types...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Orbit Type Dropdown */}

            {/* Data Status Code Dropdown */}
            <View style={styles.dropdownContainer}>
              <Text style={styles.label}>Data Status Codes</Text>
              <DropdownSelect
                options={DATA_STATUS_CODES} // list of options to choose from
                selectedValue={filters.dataStatusCode || ""} // currently selected value
                onValueChange={(value: any) =>
                  handleFilterChange("dataStatusCode", value)
                } // callback when selection changes
                primaryColor="#007AFF" // controls the color of the checkbox when selected | takes a ColorValue (refer to source code)
                dropdownStyle={styles.dropdownStyles} // controls the pressable box dropdown
                selectedItemStyle={styles.optionTextStyles}
                dropdownIconStyle={styles.dropdownIconStyles} // controls the chevron icon
                modalControls={{
                  modalOptionsContainerStyle: styles.modalStyles, // styling for bottom sheet modal
                }} // controls for bottom sheet modal | full list of props in the source code
                placeholder="Select a data status code"
                placeholderStyle={styles.placeholderStyle}
                isSearchable={true} // enables the search functionality provided by the package
                //isMultiple={true} // enables multiple selection... REALLY REALLY slow for some reason
                searchControls={{
                  textInputStyle: styles.searchInputStyles,
                  textInputContainerStyle: styles.searchContainer,
                  textInputProps: {
                    placeholder: "Search data status codes...",
                    placeholderTextColor: "#bfc8e6",
                  },
                }}
                checkboxControls={{
                  checkboxLabelStyle: styles.checkboxLabelStyle, // controls the styling for labels within the bottom sheet..... why it's here idk, im crashing out
                  checkboxStyle: styles.checkboxStyle, // controls the checkbox style (size, color, etc.)
                  checkboxUnselectedColor: "#232d44", // controls the checkbox color when unselected
                }}
              />
            </View>
            {/* END OF Data Status Code Dropdown */}
          </ScrollView>

          {/* buttons at bottom of search thingy */}
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.clearActionButton]}
            >
              <Text style={styles.actionButtonLabel} onPress={clearAllFilters}>
                Clear All Filters
              </Text>
            </TouchableOpacity>
            {/* <TouchableOpacity
              style={[styles.actionButton, styles.applyActionButton]}
            >
              
              <Text
                style={styles.actionButtonLabel}
                onPress={() => console.log(filters)}
              >
                Apply Filters
              </Text>
            </TouchableOpacity> */}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: "100%",
  },
  toggleText: {
    fontSize: 16,
    fontWeight: "bold",
    // color: "#fff",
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
    // MATT
    //backgroundColor: "#E0E1DD",
    borderRadius: 8,
    // paddingHorizontal: 15, // -> ORIGINAL
    // MATT | KEANE - padding changes for modal
    // PADDING CHANGES
    paddingHorizontal: 0,
    // END OF PADDING CHANGES
    paddingVertical: 10,
    //maxHeight: "auto", // limit height when expanded
  },
  scrollContainer: {
    //maxHeight: 400,
    //borderColor: "#00f", // temp for testing bc inspector sucks ass
    //borderWidth: 5,
    padding: 0,
    //flexGrow: 0,
    //flexShrink: 1,
  },
  dropdownContainer: {
    // borderColor: "#F00", // temp
    // borderWidth: 5,
    //borderRadius: 8,
    paddingBottom: 0,
    marginBottom: -15, // spacing between dropdowns, negative to offset internal padding of dropdown package | this is so cooked
    //height: 80, // this fits the dropdown and label nicely, but the internal padding may be messing it up without this
    //height: "40%",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#f0efec",
    //marginHorizontal: 12,
  },
  dropdownStyles: {
    borderColor: "#415A77", //"#0f0", // temp
    borderWidth: 2,
    borderRadius: 8,
    marginTop: 5,
    minHeight: 40, // controls height of dropdown, idfk why it's minHeight, just height not work; 10 good
    paddingHorizontal: 12,
    paddingVertical: 8, // overrides the internal padding in source code
    backgroundColor: "#202a3c",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    //width: "95%",
    //marginHorizontal: 12,
    //alignSelf: "center", // has a mind of its own, needs alignSelf to center as flex on container doesn't work
    // flexDirection: "row",
    // alignItems: "center", // used padding on parent of parent instead
  },
  dropdownIconStyles: {
    top: "50%",
  },
  optionTextStyles: {
    color: "#f0efec",
  },
  checkboxLabelStyle: {
    fontSize: 14,
    flex: 1,
    flexWrap: "wrap",
    width: "100%",
    maxHeight: 36, // roughly 2 lines at 18px line height
    lineHeight: 18,
    //textAlign: "left",
    color: "#f0efec",
  },
  checkboxStyle: {
    backgroundColor: "#232d44",
    borderColor: "#bfc8e6",
  },
  modalStyles: {
    paddingHorizontal: 0,
    backgroundColor: "#232C48",
    //flex: 1,
    //flexDirection: "column",
    //gap: 0,
    //paddingVertical: 20,
  },
  placeholderStyle: {
    fontSize: 14,
    color: "#888",
  },
  searchContainer: {
    //borderColor: "black",
    //borderWidth: 1,
    //backgroundColor: "black",
    backgroundColor: "#202a3c",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderRadius: 8,
  },
  searchInputStyles: {
    fontSize: 14,
    minHeight: 50, // source code default is 63
    color: "#ffffff",
    //backgroundColor: "#f0efec",
    backgroundColor: "#202a3c",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderRadius: 8,
    // paddingVertical: 5,
    //paddingHorizontal: 10,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  actionButton: {
    // padding: 12,
    // backgroundColor: "#778DA9",
    // borderRadius: 8,
    // width: "45%",
    backgroundColor: "#3D4259",
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 20,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonLabel: {
    color: "#f0efec",
    fontWeight: "bold",
    fontSize: 16,
  },
  clearActionButton: {
    backgroundColor: "#BB4430",
  },
  applyActionButton: {
    backgroundColor: "#778DA9",
  },
});
