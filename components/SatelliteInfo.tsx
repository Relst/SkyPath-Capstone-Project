//Infor table
import { azimuthToCompass } from '@/services/utils';
import { SatelliteData } from '@/types/satellite';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export function SatelliteInfo({ data , geosynchronous}: { data: SatelliteData , geosynchronous : string}) {
  if (!data) return null;

  // try a few common property names for NORAD id
  const noradId =
    (data as any).noradId ??
    (data as any).norad ??
    (data as any).norad_cat_id ??
    (data as any).norad_cat;

  const handleOpenN2YO = async (id: string | number) => {
    const url = `https://www.n2yo.com/?s=${id}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Unable to open link', url);
      }
    } catch {
      Alert.alert('Unable to open link', url);
    }
  };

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

      {/* External link button to N2YO (shows only if a NORAD id is available) */}
      {noradId != null && (
        <TouchableOpacity
          onPress={() => handleOpenN2YO(noradId)}
          style={styles.n2yoButton}
          accessibilityLabel="View more information on N2YO"
        >
          <Text style={styles.n2yoButtonText}>View More Information on N2YO</Text>
        </TouchableOpacity>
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

  /* Updated N2YO button to match Next/Prev button styling from satelliteDetails */
  n2yoButton: {
    marginTop: 12,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#26334d', // active button background like Next/Prev
    borderWidth: 1,
    borderColor: '#8994b6ff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  n2yoButtonText: {
    color: '#bfc8e6', // match Next/Prev text color
    fontWeight: '600',
    fontSize: 14,
  },
});
