//Pass Table
import { formatLocalUTCStyle } from "@/services/satelliteServices";
import { SatellitePass } from '@/types/satellite';
import React from "react";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import {formatTimeUntilForDetails} from "@/services/utils";

export function SatellitePasses({ passes, minElevation, calculating, viewingPassId, passesFound }: { passes: SatellitePass[], minElevation: number, calculating: boolean, viewingPassId: number , passesFound : number}) {
  const [currentTime, setCurrentTime] = useState(new Date());


  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  /*if (calculating && passes.length === 0) {
  return (
    <View style={{ padding: 20, alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#bfc8e6" />
      <Text style={{ color: '#bfc8e6', marginTop: 8 }}>
        Calculating passes... Found {passesFound} so far
      </Text>
    </View>
  );
  }*/

  if (!passes || passes.length === 0) return <Text style={styles.noPasses}>No passes found</Text>;

  const DetailRow = ({
    label,
    value,
  }: {
    label: string;
    value: string;
  }) => (
    <View style={styles.detailRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );



  // Only show the selected pass
  const selectedPass = passes[viewingPassId - 1];
  if (!selectedPass) return <Text style={styles.noPasses}>No pass selected</Text>;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Pass Information</Text>
      <View style={styles.passBlock}>
        <View style={styles.headerRow}>
          <Text style={styles.passTitle}>Pass {viewingPassId}</Text>
          <Text style={styles.passDate}>{formatLocalUTCStyle(new Date(selectedPass.aos0))}</Text>
        </View>
        {/* Horizontal Cards Row */}
        <View style={styles.cardsRow}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>AOS</Text>
            <Text style={styles.cardTime}>{selectedPass.aos ? new Date(selectedPass.aos).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>LOS</Text>
            <Text style={styles.cardTime}>{selectedPass.los ? new Date(selectedPass.los).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Max Elev.</Text>
            <Text style={styles.cardTime}>{selectedPass.maxElevationTime ? new Date(selectedPass.maxElevationTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
          </View>
        </View>
        <View style={styles.detailsRow}>
          {/* Left Column */}
          <View style={styles.detailsCol}>
            <View style={styles.detailRow}>
              <Text style={styles.label}>AOS (Horizon Start 0°):</Text>
              <Text style={styles.value}>{selectedPass.aos0 ? new Date(selectedPass.aos0).toLocaleTimeString() : "N/A"}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>AOS ({minElevation}° Elevation Start):</Text>
              <Text style={styles.value}>{selectedPass.aos ? new Date(selectedPass.aos).toLocaleTimeString() : "N/A"}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>LOS (Horizon End 0°):</Text>
              <Text style={styles.value}>{selectedPass.los0 ? new Date(selectedPass.los0).toLocaleTimeString() : "N/A"}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>LOS ({minElevation}° Elevation End):</Text>
              <Text style={styles.value}>{selectedPass.los ? new Date(selectedPass.los).toLocaleTimeString() : "N/A"}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Max Elevation:</Text>
              <Text style={styles.value}>
                {selectedPass.maxElevation?.toFixed(1) ?? "-"}° at {selectedPass.maxElevationTime ? new Date(selectedPass.maxElevationTime).toLocaleTimeString() : "-"}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Duration ({minElevation}° to {minElevation}°):</Text>
              <Text style={styles.value}>
                {(() => {
                  const duration = Math.floor(selectedPass.duration); // seconds
                  const hours = Math.floor(duration / 3600);
                  const minutes = Math.floor((duration % 3600) / 60);
                  const seconds = duration % 60;
                  let timeString = '';
                  if (hours > 0) timeString += `${hours}h `;
                  if (minutes > 0 || hours > 0) timeString += `${minutes}m `;
                  timeString += `${seconds}s`;
                  return timeString.trim();
                })()}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Duration (Horizon):</Text>
              <Text style={styles.value}>
                {(() => {
                  const duration = Math.floor((new Date(selectedPass.los0).getTime() - new Date(selectedPass.aos0).getTime()) / 1000); // seconds
                  const hours = Math.floor(duration / 3600);
                  const minutes = Math.floor((duration % 3600) / 60);
                  const seconds = duration % 60;
                  let timeString = '';
                  if (hours > 0) timeString += `${hours}h `;
                  if (minutes > 0 || hours > 0) timeString += `${minutes}m `;
                  timeString += `${seconds}s`;
                  return timeString.trim();
                })()}
              </Text>
            </View>
            {/* Time Till This Pass */}
            <DetailRow
              label="Status (0°)"
              value={formatTimeUntilForDetails(selectedPass.aos0, selectedPass.los0)}
            />

            <DetailRow
              label={`Status (${selectedPass.maxElevation.toFixed(0)}°)`}
              value={formatTimeUntilForDetails(selectedPass.aos, selectedPass.los)}
            />
          </View>
        </View>
        {/* White line at the bottom border */}
        {/* <View style={styles.bottomLine} /> */}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1B263B',
    flex: 1,
    paddingHorizontal: 0,
  },
  passBlock: {
    marginVertical: 0,
    padding: 18,
    borderRadius: 0,
    backgroundColor: '#232d44',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    width: '100%',
    alignSelf: 'center',
    marginHorizontal: 0,
    position: 'relative', // Needed for absolute bottom line
  },
  bottomLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: '#bfc8e6',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  passTitle: {
    fontWeight: '700',
    fontSize: 18,
    color: '#fff',
  },
  passDate: {
    fontWeight: '400',
    fontSize: 14,
    color: '#bfc8e6',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailsCol: {
    flex: 1.2,
    justifyContent: 'center',
    paddingRight: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontWeight: '600',
    color: '#bfc8e6',
    fontSize: 15,
  },
  value: {
    marginLeft: 8,
    color: '#fff',
    fontSize: 15,
    fontWeight: '400',
  },
  cardsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
    marginBottom: 18,
    width: '100%',
  },
  card: {
    backgroundColor: '#202a3c',
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    marginHorizontal: 3,
    width: '30%',
    maxWidth: 140,
    minWidth: 80,
    // Enhanced 3D effect:
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    borderWidth: 1,
    borderColor: '#8994b6ff',
    // Optional subtle gradient for more depth (requires expo-linear-gradient or similar for true gradients)
    // If you use expo, you can replace backgroundColor with a LinearGradient component.
  },
  cardTitle: {
    color: '#bfc8e6',
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 6,
  },
  cardTime: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 18,
    marginBottom: 2,
  },
  noPasses: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 20,
    color: '#bfc8e6',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 18,
    color: '#fff',
    textAlign: 'center', // Center the title
  },
});