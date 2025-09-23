import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSelectedSatellites } from "./SelectedSatellitesContext";
import type { SatelliteCatalogueType } from "@/DB/schema";
import {OPS_STATUS} from "@/types/CelestrakDatabaseTypes";

export default function SearchResultsPage() {
  const { results, searchQuery } = useLocalSearchParams<{
    results: string;
    searchQuery: string;
  }>();

  const { selected, add, remove, count } = useSelectedSatellites();
  const [satellites, setSatellites] = useState<SatelliteCatalogueType[]>([]);
  const [queryInfo, setQueryInfo] = useState<any>(null);

  useEffect(() => {
    try {
      if (results) setSatellites(JSON.parse(results));
      if (searchQuery) setQueryInfo(JSON.parse(searchQuery));
    } catch (error) {
      console.error("Failed to parse search results:", error);
      Alert.alert("Error", "Failed to load search results");
      router.back();
    }
  }, [results, searchQuery]);

  const toggleSelect = (noradCatId: string) => {
    selected.includes(noradCatId) ? remove(noradCatId) : add(noradCatId);
  };

  const selectAll = () => satellites.forEach(s => !selected.includes(s.noradCatId) && add(s.noradCatId));
  const deselectAll = () => satellites.forEach(s => selected.includes(s.noradCatId) && remove(s.noradCatId));

  const selectedInResults = satellites.filter(s => selected.includes(s.noradCatId)).length;

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : null;
  const getStatusColor = (s: SatelliteCatalogueType) => s.decayDate ? '#FF3B30' : s.opsStatusCode === '+' ? '#34C759' : ['P','B','S','X'].includes(s.opsStatusCode || '') ? '#FF9500' : '#999';
  const getStatusText = (s: SatelliteCatalogueType) => {
      if (s.decayDate) return 'Decayed'; // or match the label if you want exact case

      const status = OPS_STATUS.find(op => op.value === s.opsStatusCode);
      return status ? status.label : 'Unknown';
    };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.backButtonText}>← Back</Text></TouchableOpacity>
        <Text style={styles.headerText}>Search Results ({satellites.length})</Text>
        <TouchableOpacity onPress={() => router.push("/SatelliteSearch/SatelliteSelectionPage")}>
          <Text style={styles.cartText}>Cart ({count})</Text>
        </TouchableOpacity>
      </View>

      {/* Search Criteria */}
      {queryInfo && (
        <View style={styles.searchSummary}>
          <Text style={styles.summaryTitle}>Search Criteria:</Text>
          {queryInfo.query.name && <Text style={styles.summaryText}>• Name: {queryInfo.query.name}</Text>}
          {queryInfo.query.noradId && <Text style={styles.summaryText}>• NORAD ID: {queryInfo.query.noradId}</Text>}
          {queryInfo.filters.payload && <Text style={styles.summaryText}>• Payloads only</Text>}
          {queryInfo.filters.active && <Text style={styles.summaryText}>• Active only</Text>}
          {queryInfo.filters.onOrbit && <Text style={styles.summaryText}>• On-orbit only</Text>}
          {queryInfo.filters.objectTypes?.length > 0 && <Text style={styles.summaryText}>• Types: {queryInfo.filters.objectTypes.join(", ")}</Text>}
        </View>
      )}

      {/* Selection Controls */}
      <View style={styles.selectionControls}>
        <Text>{selectedInResults} of {satellites.length} selected</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.selectButton} onPress={selectAll}><Text style={styles.selectButtonText}>Select All</Text></TouchableOpacity>
          <TouchableOpacity style={styles.deselectButton} onPress={deselectAll}><Text style={styles.deselectButtonText}>Deselect All</Text></TouchableOpacity>
        </View>
      </View>

      {/* Satellite List */}
      <ScrollView style={styles.content}>
        {satellites.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text>No satellites found</Text>
          </View>
        ) : satellites.map(s => (
          <TouchableOpacity key={s.noradCatId} style={[styles.satelliteItem, selected.includes(s.noradCatId) && styles.satelliteSelected]} onPress={() => toggleSelect(s.noradCatId)}>
            <View style={styles.satelliteHeader}>
              <Text style={styles.satelliteName}>{s.objectName}</Text>
              <View style={{ flexDirection:'row', alignItems:'center' }}>
                <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(s) }]} />
                <Text style={{ color: getStatusColor(s) }}>{getStatusText(s)}</Text>
              </View>
            </View>
            <Text>NORAD: {s.noradCatId}</Text>
            <Text>Type: {s.objectType}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.newSearchButton} onPress={() => router.back()}><Text style={styles.newSearchButtonText}>New Search</Text></TouchableOpacity>
        {count > 0 && (
          <TouchableOpacity
            style={styles.finalizeButton}
            onPress={() => router.push({
              pathname: "/SatelliteSearch/SatelliteResultPage",
              params: { selected: JSON.stringify(selected), queryInfo: JSON.stringify(queryInfo) }
            })}
          >
            <Text style={styles.finalizeButtonText}>Proceed to Query ({count})</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:{flex:1,backgroundColor:'#f5f5f5'},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:'white',borderBottomWidth:1,borderBottomColor:'#e0e0e0'},
  backButtonText:{fontSize:16,color:'#007AFF',fontWeight:'600'},
  headerText:{fontSize:18,fontWeight:'bold'},
  cartText:{color:'#007AFF',fontWeight:'600'},
  searchSummary:{backgroundColor:'#e8f4f8',padding:12,margin:8,borderRadius:8},
  summaryTitle:{fontWeight:'600'},
  summaryText:{fontSize:12,color:'#666'},
  selectionControls:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:'white',padding:12,marginHorizontal:8,marginTop:8,borderRadius:8},
  selectButton:{backgroundColor:'#34C759',paddingHorizontal:12,paddingVertical:6,borderRadius:16},
  selectButtonText:{color:'white',fontSize:12,fontWeight:'500'},
  deselectButton:{backgroundColor:'#FF3B30',paddingHorizontal:12,paddingVertical:6,borderRadius:16},
  deselectButtonText:{color:'white',fontSize:12,fontWeight:'500'},
  content:{flex:1,padding:8},
  emptyContainer:{flex:1,justifyContent:'center',alignItems:'center',padding:40},
  satelliteItem:{backgroundColor:'white',borderRadius:8,padding:16,marginBottom:8,borderWidth:1,borderColor:'#e0e0e0'},
  satelliteSelected:{borderColor:'#34C759',backgroundColor:'#f8fff8'},
  satelliteHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:6},
  satelliteName:{fontSize:16,fontWeight:'600'},
  statusIndicator:{width:8,height:8,borderRadius:4,marginRight:6},
  bottomActions:{flexDirection:'row',backgroundColor:'white',padding:16,borderTopWidth:1,borderTopColor:'#e0e0e0',gap:12},
  newSearchButton:{flex:1,backgroundColor:'#007AFF',padding:16,borderRadius:8,alignItems:'center'},
  newSearchButtonText:{color:'white',fontWeight:'600'},
  finalizeButton:{flex:2,backgroundColor:'#FF9500',padding:16,borderRadius:8,alignItems:'center'},
  finalizeButtonText:{color:'white',fontWeight:'600'}
});
