//Infor table
import { View, Text, StyleSheet } from 'react-native';
import { SatelliteData } from '@/types/satellite';

export function SatelliteInfo({ data }: { data: SatelliteData }) {
  if (!data) return null;
  function azimuthToCompass(deg: number): string {
  const directions = [
    'N','NNE','NE','ENE','E','ESE','SE','SSE',
    'S','SSW','SW','WSW','W','WNW','NW','NNW'
  ];
  const index = Math.round(deg / 22.5) % 16;
  return directions[index];
}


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
        <Text style={styles.value}>{data.azimuth.toFixed(2)}°{azimuthToCompass(data.azimuth)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Elevation:</Text>
        <Text style={styles.value}>{data.elevation.toFixed(2)}°</Text>
      </View>
      <View style={styles.row}>
          <Text style={styles.label}>Norad Id:</Text>
        <Text style={styles.value}>{data.noradId}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  passBlock: {
    marginVertical: 12,
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontWeight: '600',
    color: '#333',
  },
  value: {
    marginLeft: 8,
    color: '#555',
  },
});
