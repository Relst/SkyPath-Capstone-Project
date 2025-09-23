import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { searchSatelliteCatalogue } from "@/DB/DatabaseQuery";
import { useSelectedSatellites } from "@/app/SatelliteSearch/SelectedSatellitesContext";
import {
  OWNERS,
  LAUNCH_SITES,
  OPS_STATUS,
  OBJECT_TYPES,
  ORBIT_CENTERS,
  ORBIT_TYPES,
  DATA_STATUS_CODES
} from "@/types/CelestrakDatabaseTypes";
import {AntDesign} from "@expo/vector-icons";

export default function SatelliteSearchPage() {
  const db = useDrizzleDB();
  const { count } = useSelectedSatellites();

  // Basic search
  const [name, setName] = useState("");
  const [noradId, setNoradId] = useState("");
  const [catalog, setCatalog] = useState("");
  const [maxResults, setMaxResults] = useState("50"); // Default query limit

  // Advanced search
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [owners, setOwners] = useState<string | undefined>();
  const [launchSites, setLaunchSites] = useState<string | undefined>();
  const [objectTypes, setObjectTypes] = useState<string[]>([]);
  const [operationalStatuses, setOperationalStatuses] = useState<string[]>([]);
  const [orbitCenters, setOrbitCenters] = useState<string | undefined>();
  const [orbitTypes, setOrbitTypes] = useState<string[]>([]);
  const [dataStatusCodes, setDataStatusCodes] = useState<string[]>([]);

  // Min/Max ranges
  const [periodRange, setPeriodRange] = useState<[string, string]>(["", ""]);
  const [inclinationRange, setInclinationRange] = useState<[string, string]>(["", ""]);
  const [apogeeRange, setApogeeRange] = useState<[string, string]>(["", ""]);
  const [perigeeRange, setPerigeeRange] = useState<[string, string]>(["", ""]);
  const [rcsRange, setRcsRange] = useState<[string, string]>(["", ""]);

  const [loading, setLoading] = useState(false);

  const toggleArrayValue = (array: string[], value: string, setter: (arr: string[]) => void) => {
    if (array.includes(value)) setter(array.filter(item => item !== value));
    else setter([...array, value]);
  };

  const handleSearch = async () => {
    const basicFilled = name.trim() || noradId.trim() || catalog.trim();
    const advancedSelected =
      owners || launchSites ||
      objectTypes.length > 0 ||
      operationalStatuses.length > 0 ||
      orbitCenters || orbitTypes.length > 0 ||
      dataStatusCodes.length > 0 ||
      periodRange.some(Boolean) || inclinationRange.some(Boolean) ||
      apogeeRange.some(Boolean) || perigeeRange.some(Boolean) || rcsRange.some(Boolean);

    if (!basicFilled && !advancedSelected) {
      Alert.alert("Search Required", "Please enter at least one basic search field or select an advanced filter");
      return;
    }

    setLoading(true);
    try {
      const query = { name: name.trim(), noradId: noradId.trim(), catalog: catalog.trim() };
      const filters = {
        owners: owners ? owners : undefined,
        launchSites: launchSites ? launchSites : undefined,
        objectTypes: objectTypes.length > 0 ? objectTypes : undefined,
        operationalStatuses: operationalStatuses.length > 0 ? operationalStatuses : undefined,
        orbitCenters: orbitCenters ? orbitCenters : undefined,
        orbitTypes: orbitTypes.length > 0 ? orbitTypes : undefined,
        dataStatusCodes: dataStatusCodes.length > 0 ? dataStatusCodes : undefined,
        periodRange: periodRange[0] || periodRange[1] ? [Number(periodRange[0]) || 0, Number(periodRange[1]) || undefined] : undefined,
        inclinationRange: inclinationRange[0] || inclinationRange[1] ? [Number(inclinationRange[0]) || 0, Number(inclinationRange[1]) || undefined] : undefined,
        apogeeRange: apogeeRange[0] || apogeeRange[1] ? [Number(apogeeRange[0]) || 0, Number(apogeeRange[1]) || undefined] : undefined,
        perigeeRange: perigeeRange[0] || perigeeRange[1] ? [Number(perigeeRange[0]) || 0, Number(perigeeRange[1]) || undefined] : undefined,
        rcsRange: rcsRange[0] || rcsRange[1] ? [Number(rcsRange[0]) || 0, Number(rcsRange[1]) || undefined] : undefined,
      };
      const limit = parseInt(maxResults) || 500;

      const results = await searchSatelliteCatalogue(db, query, filters, limit, "objectName", true);

      router.push({
        pathname: "/SatelliteSearch/SatelliteResultPage",
        params: { results: JSON.stringify(results), searchQuery: JSON.stringify({ query, filters }) }
      });
    } catch (e) {
      console.error(e);
      Alert.alert("Search Error", "Failed to search satellites");
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setName(""); setNoradId(""); setCatalog(""); setMaxResults("50");
    setOwners(undefined); setLaunchSites(undefined);
    setObjectTypes([]); setOperationalStatuses([]);
    setOrbitCenters(undefined); setOrbitTypes([]);
    setDataStatusCodes([]);
    setPeriodRange(["", ""]); setInclinationRange(["", ""]);
    setApogeeRange(["", ""]); setPerigeeRange(["", ""]); setRcsRange(["", ""]);
  };

  const renderDropdown = (label: string, options: { code?: string; value?: string; label: string }[], selected: string | undefined, setter: (val: string) => void) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{label}</Text>
      <Picker selectedValue={selected} onValueChange={setter} style={styles.picker}>
        <Picker.Item label={`Select ${label}`} value={undefined} />
        {options.map(opt => (
          <Picker.Item key={ opt.value} label={opt.label} value={ opt.value} />
        ))}
      </Picker>
    </View>
  );

  const renderChips = (label: string, options: { value: string; label: string }[], selected: string[], setter: (arr: string[]) => void) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{label}</Text>
      <View style={styles.chipContainer}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.chip, selected.includes(opt.value) && styles.chipActive]}
            onPress={() => toggleArrayValue(selected, opt.value, setter)}
          >
            <Text style={[styles.chipText, selected.includes(opt.value) && styles.chipTextActive]}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );


  const renderRangeInput = (label: string, range: [string, string], setter: (r: [string, string]) => void) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Min"
          keyboardType="numeric"
          value={range[0]}
          onChangeText={(v) => setter([v, range[1]])}
        />
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Max"
          keyboardType="numeric"
          value={range[1]}
          onChangeText={(v) => setter([range[0], v])}
        />
      </View>
    </View>
  );

type CollapsibleSectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

const CollapsibleSection = ({ title, children, defaultOpen = false }: CollapsibleSectionProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <View style={styles.section}>
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={() => setIsOpen(prev => !prev)}
        activeOpacity={0.7}
      >
        <Text style={styles.sectionTitle}>{title}</Text>
        <AntDesign name={isOpen ? "up" : "down"} size={18} color="#333" />
      </TouchableOpacity>

      <Collapsible collapsed={!isOpen}>
        <View style={styles.sectionContent}>
          {children}
        </View>
      </Collapsible>
    </View>
  );
};




  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Search Satellites</Text>
        <TouchableOpacity style={styles.cartButton} onPress={() => router.push("/SatelliteSearch/SatelliteSelectionPage")}>
          <Text style={styles.cartText}>Cart ({count})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Basic Search */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Search</Text>
          <TextInput style={styles.input} placeholder="Satellite Name" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="NORAD Catalog Number" value={noradId} onChangeText={setNoradId} keyboardType="numeric" />
          <TextInput style={styles.input} placeholder="Catalog" value={catalog} onChangeText={setCatalog} />
          <TextInput
            style={styles.input}
            placeholder="Max Responses"
            value={maxResults}
            onChangeText={setMaxResults}
            keyboardType="numeric"
          />
        </View>

        {/* Advanced toggle */}
        <TouchableOpacity style={styles.advancedToggle} onPress={() => setShowAdvanced(!showAdvanced)}>
          <Text style={styles.advancedToggleText}>{showAdvanced ? "Hide" : "Show"} Advanced Options</Text>
        </TouchableOpacity>

          {showAdvanced && (
          <>
            {/* Owner */}
            {renderDropdown("Owner", OWNERS, owners, setOwners)}

            {/* Launch Site */}
            {renderDropdown("Launch Site", LAUNCH_SITES, launchSites, setLaunchSites)}

            {/* Orbit Center */}
            {renderDropdown("Orbit Center", ORBIT_CENTERS, orbitCenters, setOrbitCenters)}

            {/* Object Types */}
            {renderChips("Object Types", OBJECT_TYPES, objectTypes, setObjectTypes)}

            {/* Operational Status */}
            {renderChips("Operational Status", OPS_STATUS, operationalStatuses, setOperationalStatuses)}

            {/* Orbit Types */}
            {renderChips("Orbit Type", ORBIT_TYPES, orbitTypes, setOrbitTypes)}

            {/* Data Status */}
            {renderChips("Data Status", DATA_STATUS_CODES, dataStatusCodes, setDataStatusCodes)}

            {/* Numeric Ranges */}
            {renderRangeInput("Period (min)", periodRange, setPeriodRange)}
            {renderRangeInput("Inclination (°)", inclinationRange, setInclinationRange)}
            {renderRangeInput("Apogee (km)", apogeeRange, setApogeeRange)}
            {renderRangeInput("Perigee (km)", perigeeRange, setPerigeeRange)}
            {renderRangeInput("RCS", rcsRange, setRcsRange)}
          </>
        )}
      </ScrollView>

      {/* Fixed buttons */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity style={[styles.searchButton, loading && styles.buttonDisabled]} onPress={handleSearch} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.searchButtonText}>Search</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.clearButton} onPress={clearSearch}>
          <Text style={styles.clearButtonText}>Clear</Text>
        </TouchableOpacity>
      </View>

      {count > 0 && (
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.finalizeButton} onPress={() => router.push("/SatelliteSearch/SatelliteResultPage")}>
            <Text style={styles.finalizeButtonText}>Finalize Query ({count} satellites)</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// Styles remain mostly the same
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  headerText: { fontSize: 20, fontWeight: 'bold' },
  cartButton: { backgroundColor: '#007AFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  cartText: { color: 'white', fontWeight: '600' },
  content: { flex: 1 },
  section: { backgroundColor: 'white', margin: 8, padding: 16, borderRadius: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 8, fontSize: 16 },
  filterButton: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 8, backgroundColor: '#f9f9f9' },
  filterActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  filterText: { textAlign: 'center', fontSize: 16 },
  filterTextActive: { color: 'white', fontWeight: '600' },
  advancedToggle: { backgroundColor: '#e8f4f8', margin: 8, padding: 12, borderRadius: 8, alignItems: 'center' },
  advancedToggleText: { fontSize: 16, fontWeight: '600', color: '#007AFF' },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f9f9f9', margin: 4 },
  chipActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  chipText: { fontSize: 14 },
  chipTextActive: { color: 'white', fontWeight: '500' },
  fixedButtonContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 16, gap: 12, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  searchButton: { flex: 1, backgroundColor: '#34C759', padding: 16, borderRadius: 8, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  searchButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  clearButton: { flex: 1, backgroundColor: '#FF3B30', padding: 16, borderRadius: 8, alignItems: 'center' },
  clearButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  bottomActions: { backgroundColor: 'white', padding: 16, borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  finalizeButton: { backgroundColor: '#FF9500', padding: 16, borderRadius: 8, alignItems: 'center' },
  finalizeButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  }
});
