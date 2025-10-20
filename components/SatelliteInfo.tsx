//Infor table
import {azimuthToCompass, getTleObject, TLEData} from '@/services/utils';
import { SatelliteData } from '@/types/satellite';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as tle from "tle.js";
import React, {useState} from "react";

export function SatelliteInfo({ data , geosynchronous}: { data: SatelliteData , geosynchronous : string}) {
  const [tleExpanded, setTleExpanded] = useState(false);
  let tleData : TLEData | undefined;
  if (!data) return null;
  if (data.tle1 && data.tle2) {
      const tleString = `${data.tle1}\n${data.tle2}`;
      tleData = getTleObject(tleString);

  }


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

      {/* TLE Information Dropdown */}
      {tleData && (
        <View style={styles.tleSection}>
          <TouchableOpacity
            onPress={() => setTleExpanded(!tleExpanded)}
            style={styles.tleHeader}
            accessibilityLabel="Toggle TLE Information"
          >
            <Text style={styles.tleHeaderText}>TLE Information</Text>
            <Text style={styles.tleArrow}>{tleExpanded ? '▼' : '▶'}</Text>
          </TouchableOpacity>

          {tleExpanded && (
            <View style={styles.tleContent}>

              {/* COSPAR */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>International Designator (COSPAR):</Text>
                  <Text style={styles.tleItemValue}>{tleData.cospar}</Text>
                </View>
              </View>

              {/* Classification */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Classification:</Text>
                  <Text style={styles.tleItemValue}>
                    {tleData.classification === 'U' ? 'Unclassified' : tleData.classification}
                  </Text>
                </View>
              </View>

              {/* Epoch Timestamp */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleColumn}>
                  <View style={styles.tleRow}>
                    <Text style={styles.tleItemLabel}>Epoch Timestamp:</Text>
                    <Text style={styles.tleItemValue}>
                      {new Date(tleData.epochTimestamp).toLocaleString('en-NZ', { timeZoneName: 'short' })}
                    </Text>
                  </View>
                  <View style={[styles.tleRow, {marginTop: 3, marginBottom: 2}]}>
                  <Text style={[styles.tleItemLabel, {paddingLeft: 12}]}>
                    True Epoch:
                  </Text>
                  <Text style={styles.tleItemValue}>{tleData.epoch}</Text>
                  </View>
                </View>
              </View>

              {/* Orbital Inclination */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Orbital Inclination:</Text>
                  <Text style={styles.tleItemValue}>{tleData.inclination.toFixed(4)}°</Text>
                </View>
              </View>

              {/* Right Ascension */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Right Ascension of Ascending Node:</Text>
                  <Text style={styles.tleItemValue}>{tleData.rightAscension.toFixed(4)}°</Text>
                </View>
              </View>

              {/* Orbital Eccentricity */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Orbital Eccentricity:</Text>
                  <Text style={styles.tleItemValue}>{tleData.eccentricity.toFixed(7)}</Text>
                </View>
              </View>

              {/* Argument of Perigee */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Argument of Perigee:</Text>
                  <Text style={styles.tleItemValue}>{tleData.perigee.toFixed(4)}°</Text>
                </View>
              </View>

              {/* Mean Anomaly */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Mean Anomaly:</Text>
                  <Text style={styles.tleItemValue}>{tleData.meanAnomaly.toFixed(4)}°</Text>
                </View>
              </View>

              {/* Mean Motion */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Mean Motion:</Text>
                  <Text style={styles.tleItemValue}>{tleData.meanMotion.toFixed(8)} rev/day</Text>
                </View>
              </View>

              {/* Revolution Number at Epoch */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Revolution Number at Epoch:</Text>
                  <Text style={styles.tleItemValue}>{tleData.revNumberAtEpoch}</Text>
                </View>
              </View>

              {/* B* Drag Coefficient */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>B* Drag Coefficient:</Text>
                  <Text style={styles.tleItemValue}>{tleData.bstarDrag.toExponential(5)}</Text>
                </View>
              </View>

              {/* Mean Motion Derivative */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Mean Motion Derivative:</Text>
                  <Text style={styles.tleItemValue}>{tleData.firstTimeDerivative.toExponential(5)} rev/day²</Text>
                </View>
              </View>

              {/* Mean Motion 2nd Derivative */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Mean Motion 2nd Derivative:</Text>
                  <Text style={styles.tleItemValue}>{tleData.secondTimeDerivative.toExponential(5)} rev/day³</Text>
                </View>
              </View>

              {/* Element Set Number */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Element Set Number:</Text>
                  <Text style={styles.tleItemValue}>{tleData.tleSetNumber}</Text>
                </View>
              </View>

              {/* Ephemeris Type */}
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={styles.tleItemLabel}>Ephemeris Type:</Text>
                  <Text style={styles.tleItemValue}>{tleData.orbitModel}</Text>
                </View>
              </View>
              <View style={styles.tleItem}>
                <Text style={styles.tleBullet}>•</Text>
                <View style={styles.tleRow}>
                  <Text style={[styles.tleItemValue, {textAlign: "left"}]}>{`${data.tle1}\n${data.tle2}`}</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}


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
  tleSection: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#3a4a6a',
    paddingTop: 12,
  },
  tleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  tleHeaderText: {
    fontWeight: '600',
    color: '#bfc8e6',
    fontSize: 15,
  },
  tleArrow: {
    color: '#bfc8e6',
    fontSize: 12,
  },
  tleContent: {
    marginTop: 8,
    paddingLeft: 8,
  },
  tleItem: {
    flexDirection: 'row',
    marginBottom: 6,
    alignItems: 'flex-start',
    justifyContent: 'space-between'
  },
  tleBullet: {
    color: '#8994b6',
    fontSize: 15,
    marginRight: 8,
    marginTop: 2,
  },
  tleRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  flex: 1,
  },
  tleItemLabel: {
    color: '#bfc8e6',
    fontWeight: '500',
    textAlign: 'left',
    flexShrink: 1,
  },
  tleItemValue: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'right',
    flexShrink: 0,
  },
  tleColumn: {
    flex: 1,
    flexDirection: 'column',
  },
  epochSubtext: {
  color: '#bfc8e6',
  fontSize: 12,
  fontStyle: 'italic',
  opacity: 0.8,
  marginTop: 2,
  marginLeft: 12,
},
});
