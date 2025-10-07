//Infor table
import { SatelliteData } from '@/types/satellite';
import { StyleSheet, Text, View } from 'react-native';
import {azimuthToCompass} from '@/services/utils';

export function SatelliteInfo({ data , geosynchronous}: { data: SatelliteData , geosynchronous : string}) {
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
      <View style={styles.row}>
        <Text style={styles.label}>Geosynchronous:</Text>
        <Text style={styles.value}>{geosynchronous}</Text>
      </View>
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
});
