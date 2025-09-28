//Pass Table
import { formatLocalUTCStyle } from "@/services/satelliteServices";
import { SatellitePass } from '@/types/satellite';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export function SatellitePasses({ passes, minElevation, calculating }: { passes: SatellitePass[], minElevation: number , calculating : boolean }) {
  if (!passes || passes.length === 0) return <Text style={styles.noPasses}>No passes found</Text>;
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Satellite Passes</Text>
      {passes.length === 0 && !calculating ? (
        <Text style={styles.noPasses}>No passes found for the selected criteria</Text>
      ) : (
        passes.map((pass, idx) => (
          <View key={idx} style={styles.passBlock}>
            <View style={styles.headerRow}>
              <Text style={styles.passTitle}>Pass {idx + 1}</Text>
              <Text style={styles.passDate}>{formatLocalUTCStyle(new Date(pass.aos0))}</Text>
            </View>
            {/* Horizontal Cards Row */}
            <View style={styles.cardsRow}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>AOS</Text>
                <Text style={styles.cardTime}>{pass.aos ? new Date(pass.aos).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>LOS</Text>
                <Text style={styles.cardTime}>{pass.los ? new Date(pass.los).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Max Elev.</Text>
                <Text style={styles.cardTime}>{pass.maxElevationTime ? new Date(pass.maxElevationTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</Text>
              </View>
            </View>
            <View style={styles.detailsRow}>
              {/* Left Column */}
              <View style={styles.detailsCol}>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>AOS (Horizon Start 0°):</Text>
                  <Text style={styles.value}>{pass.aos0 ? new Date(pass.aos0).toLocaleTimeString() : "N/A"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>AOS ({minElevation}° Elevation Start):</Text>
                  <Text style={styles.value}>{pass.aos ? new Date(pass.aos).toLocaleTimeString() : "N/A"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>LOS (Horizon End 0°):</Text>
                  <Text style={styles.value}>{pass.los0 ? new Date(pass.los0).toLocaleTimeString() : "N/A"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>LOS ({minElevation}° Elevation End):</Text>
                  <Text style={styles.value}>{pass.los ? new Date(pass.los).toLocaleTimeString() : "N/A"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Max Elevation:</Text>
                  <Text style={styles.value}>
                    {pass.maxElevation?.toFixed(1) ?? "-"}° at {pass.maxElevationTime ? new Date(pass.maxElevationTime).toLocaleTimeString() : "-"}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Duration ({minElevation}° to {minElevation}°):</Text>
                  <Text style={styles.value}>
                    {(() => {
                      const duration = Math.floor(pass.duration); // seconds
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
                      const duration = Math.floor((new Date(pass.los0).getTime() - new Date(pass.aos0).getTime()) / 1000); // seconds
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
                {(() => {
                  const now = new Date();
                  const passTime = new Date(pass.aos);
                  const timeDiff = Math.max(0, Math.floor((passTime.getTime() - now.getTime()) / 1000));
                  if (passTime > now) {
                    const days = Math.floor(timeDiff / (60 * 60 * 24));
                    const hours = Math.floor((timeDiff % (60 * 60 * 24)) / (60 * 60));
                    const minutes = Math.floor((timeDiff % (60 * 60)) / 60);
                    let timeString = '';
                    if (days > 0) timeString += `${days}d `;
                    if (hours > 0 || days > 0) timeString += `${hours}h `;
                    timeString += `${minutes}m`;
                    return (
                      <View style={styles.detailRow}>
                        <Text style={styles.label}>T till pass:</Text>
                        <Text style={styles.value}>
                          {timeString.trim()}
                        </Text>
                      </View>
                    );
                  }
                  return null;
                })()}
              </View>
            </View>
            {/* White line at the bottom border */}
            <View style={styles.bottomLine} />
          </View>
        ))
      )}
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
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    borderWidth: 1,
    borderColor: '#26334d',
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