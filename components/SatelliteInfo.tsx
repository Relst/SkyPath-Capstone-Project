//Infor table
import { SatelliteData } from '@/types/satellite';
import {Animated, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {azimuthToCompass} from '@/services/utils';
import {useEffect, useRef, useState} from "react";
import {OrbitClassification} from "@/app/satelliteDetails";

export function SatelliteInfo({ data , geostationary}: { data: SatelliteData , geostationary : OrbitClassification}) {
  const [expanded, setExpanded] = useState(false);
  const animation = useRef(new Animated.Value(0)).current; // 0 = collapsed, 1 = expanded

  useEffect(() => {
    Animated.timing(animation, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [expanded]);

  // Interpolate height from 0 → auto (approximate with maxHeight)
  const height = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 120], // adjust max height if needed
  });

  const opacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  if (!data) return null;


  return (
    <View style={styles.passBlock}>
      <View style={styles.row}>
        <Text style={styles.label}>Timestamp:</Text>
        <Text style={styles.value}>{data.timestamp.toLocaleTimeString()}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Latitude:</Text>
        <Text style={styles.value}>{data.latitude.toFixed(4)}°</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Longitude:</Text>
        <Text style={styles.value}>{data.longitude.toFixed(4)}°</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Altitude:</Text>
        <Text style={styles.value}>{data.altitude.toFixed(2)} km</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Azimuth:</Text>
        <Text style={styles.value}>{data.azimuth.toFixed(2)}° {azimuthToCompass(data.azimuth)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Elevation:</Text>
        <Text style={styles.value}>{data.elevation.toFixed(2)}°</Text>
      </View>
      {/* Additional Info Dropdown */}
      <TouchableOpacity
        style={[styles.row, styles.dropdownHeader]}
        onPress={() => setExpanded(!expanded)}
      >
        <Text style={styles.label}>
          {expanded ? 'Hide Additional Info ▲' : 'Show Additional Info ▼'}
        </Text>
      </TouchableOpacity>

        {expanded && (
          <View style={styles.dropdownContent}>
            <View style={styles.row}>
              <Text style={styles.label}>Orbit Type:</Text>
              <Text style={styles.value}>{geostationary.orbitType}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Orbit Classification:</Text>
              <Text style={styles.value}>{geostationary.state}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Period:</Text>
              <Text style={styles.value}>{geostationary.period} minutes</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Inclination:</Text>
              <Text style={styles.value}>{geostationary.inclination}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Eccentricity:</Text>
              <Text style={styles.value}>{geostationary.eccentricity}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Apogee (km):</Text>
              <Text style={styles.value}>{geostationary.apogee}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Perigee (km):</Text>
              <Text style={styles.value}>{geostationary.perigee}</Text>
            </View>
          </View>
        )}

    </View>
  );
}

const styles = StyleSheet.create({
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
  },
  row: {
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
    dropdownHeader: {
    justifyContent: 'center',
  },
  dropdownContent: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#444',
    paddingTop: 8,
  },
});
