//Pass Table
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SatellitePass } from '@/types/satellite';
import { formatDuration } from '@/services/utils';

export function SatellitePasses({ passes, minElevation }: { passes: SatellitePass[], minElevation: number }) {
  if (!passes || passes.length === 0) return <Text style={styles.noPasses}>No passes found</Text>;

  return (
    <ScrollView>
  <Text style={styles.title}>Upcoming Passes</Text>

  {passes.length === 0 && !calculating ? (
    <Text style={styles.noPasses}>No passes found for the selected criteria</Text>
  ) : (
    passes.map((pass, idx) => (
      <View key={idx} style={styles.passBlock}>
        <Text style={styles.passTitle}>Pass {idx + 1}</Text>

        <Text style={styles.subTitle}>
          Date: {`${new Date(pass.aos).getFullYear()}-${(new Date(pass.aos).getMonth() + 1)
            .toString()
            .padStart(2, "0")}-${new Date(pass.aos).getDate().toString().padStart(2, "0")}`}
        </Text>

        {/* AOS */}
        <Text style={styles.subTitle}>AOS:</Text>
        <View style={styles.subBlock}>
          <View style={styles.row}>
            <Text style={styles.label}>Horizon Start (0°):</Text>
            <Text style={styles.value}>{pass.aos0 ? new Date(pass.aos0).toLocaleTimeString() : "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{minElevation}° Elevation Start:</Text>
            <Text style={styles.value}>{pass.aos ? new Date(pass.aos).toLocaleTimeString() : "N/A"}</Text>
          </View>
        </View>

        {/* Max Elevation */}
        <View style={styles.row}>
          <Text style={styles.label}>Max Elevation:</Text>
          <Text style={styles.value}>
            {pass.maxElevation?.toFixed(1) ?? "-"}° at {pass.maxElevationTime ? new Date(pass.maxElevationTime).toLocaleTimeString() : "-"}
          </Text>
        </View>

        {/* LOS */}
        <Text style={styles.subTitle}>LOS:</Text>
        <View style={styles.subBlock}>
          <View style={styles.row}>
            <Text style={styles.label}>{minElevation}° Elevation End:</Text>
            <Text style={styles.value}>{pass.los ? new Date(pass.los).toLocaleTimeString() : "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Horizon End (0°):</Text>
            <Text style={styles.value}>{pass.los0 ? new Date(pass.los0).toLocaleTimeString() : "N/A"}</Text>
          </View>
        </View>

        {/* Duration */}
        <View style={styles.row}>
          <Text style={styles.label}>Duration ({minElevation}° to {minElevation}°):</Text>
          <Text style={styles.value}>{formatDuration(Math.floor(pass.duration))}</Text>
        </View>

        {/* Time Till This Pass */}
        {(() => {
          const now = new Date();
          const passTime = new Date(pass.aos);
          const timeDiff = Math.max(0, Math.floor((passTime.getTime() - now.getTime()) / 1000));

          if (passTime > now) {
            return (
              <View style={styles.row}>
                <Text style={styles.label}>Time Till This Pass:</Text>
                <Text style={styles.value}>
                  {Math.floor(timeDiff / 86400)}d {Math.floor((timeDiff % 86400) / 3600)}h{" "}
                  {Math.floor((timeDiff % 3600) / 60)}m {timeDiff % 60}s
                </Text>
              </View>
            );
          }
          return null;
        })()}
      </View>
    ))
  )}
</ScrollView>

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
  passTitle: {
    fontWeight: '700',
    marginBottom: 6,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontWeight: '600',
    color: '#333',
  },
  value: {
    marginLeft: 8,
    color: '#555',
  },
  noPasses: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 20,
    color: '#666',
  },
});