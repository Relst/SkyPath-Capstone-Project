import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";
import { getSettings, setSettings } from "@/services/settingServices";
import { DEFAULT_USER_SETTINGS, SETTINGS_OPTIONS, USER_SETTINGS } from "@/types/Settings";
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as LocationServices from 'expo-location';
import { useFocusEffect } from "expo-router";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IntegerInputProps = {
  value: number | '';
  onChange: (val: number | string) => void;
  min: number;
  max: number;
  error?: string;
  unit: string;
  placeholder?: string;
};

const IntegerInput = ({ value, onChange, min, max, error, unit, placeholder }: IntegerInputProps) => (
  <View style={{ marginBottom: 8, position: 'relative' }}>
    <TextInput
      style={[styles.input, error && styles.inputError, { paddingRight: 40 }]}
      keyboardType="number-pad"
      placeholder={placeholder}
      value={value.toString()}
      onChangeText={val => {
        // Only allow positive integers
        if (val === '' || /^\d+$/.test(val)) {
          onChange(val);
        }
      }}
    />
    <View style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }}>
      <Text style={{ color: '#bfc8e6', fontSize: 16 }}>{unit}</Text>
    </View>
    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
);

type NumericInputProps = {
  value: number | '';
  onChange: (val: number | string) => void;
  min: number;
  max: number;
  error?: string;
  placeholder?: string;
  unit?: string;
};

const NumericInput = ({ value, onChange, min, max, error, placeholder, unit }: NumericInputProps) => (
  <View style={{ marginBottom: 8, position: 'relative' }}>
    <TextInput
      style={[styles.input, error && styles.inputError, unit ? { paddingRight: 30 } : null]}
      keyboardType="numbers-and-punctuation"
      placeholder={placeholder}
      value={value.toString()}
      onChangeText={val => {
        // Allow empty, '.', '-', '-.' and valid numbers (float/negative)
        if (
          val === '' ||
          val === '.' ||
          val === '-' ||
          val === '-.' ||
          /^-?\d*\.?\d*$/.test(val)
        ) {
          onChange(val);
        }
      }}
    />
    {unit && (
      <View style={{
        position: 'absolute',
        right: 12,
        top: 0,
        height: 40,
        justifyContent: 'center',
        pointerEvents: 'none',
      }}>
        <Text style={{ color: '#bfc8e6', fontSize: 16 }}>{unit}</Text>
      </View>
    )}
    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
);

export default function UserSettings() {
  const [showStepModal, setShowStepModal] = useState(false);
  const predictionStepSizes = {
    Accurate: '10 seconds',
    Balanced: '20 seconds',
    Performance: '50 seconds',
    Fast: '100 seconds',
  };
  const [initialSettings, setInitialSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);
  const db = useDrizzleDB();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("Recalculating...");

  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;
      (async () => {
        try {
          const userSettings = await getSettings();
          if (isActive) setInitialSettings(userSettings ?? DEFAULT_USER_SETTINGS);
        } catch (err) {
          console.error(err);
        }
      })();
      return () => { isActive = false; };
    }, [])
  );

  const { control, handleSubmit, reset, formState: { errors, isValid }, watch } = useForm({
    defaultValues: initialSettings,
    mode: "onChange",
  });

  useEffect(() => {
    reset(initialSettings);
  }, [initialSettings]);

  const onSubmit = async (data: USER_SETTINGS) => {
    // Coerce all numeric fields to numbers
    const coerced = {
      ...data,
      TIME_TO_UPDATE: Number(data.TIME_TO_UPDATE),
      DAYS_TO_LOOK_AHEAD: Number(data.DAYS_TO_LOOK_AHEAD),
      MIN_ELEVATION: Number(data.MIN_ELEVATION),
      CUSTOM_ALTITUDE:
        (typeof data.CUSTOM_ALTITUDE === 'string' && data.CUSTOM_ALTITUDE !== '')
          ? Number(data.CUSTOM_ALTITUDE)
          : (typeof data.CUSTOM_ALTITUDE === 'number' ? data.CUSTOM_ALTITUDE : undefined),
      LOCATION: {
        LATITUDE: Number(data.LOCATION.LATITUDE),
        LONGITUDE: Number(data.LOCATION.LONGITUDE),
        ALTITUDE: Number(data.LOCATION.ALTITUDE),
      },
    };
    try {
      await setSettings(coerced, db, setShowModal, setName);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  const validateNumber = (value: number | '', min: number, max: number) => {
    if (value === '' || value === null || value === undefined) return "This field is required";
    if (isNaN(value)) return "Must be a number";
    if (value < min || value > max) return `Must be between ${min} and ${max}`;
    return true;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {showModal && (
        <RefreshApplicationModal visible={showModal} message={name} />
      )}

      <View style={styles.headerContainer}>
        <Text style={styles.headerDesc}>
          Customize the way how you want to update your satellites, check locations, and check other user information
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* TIME_TO_UPDATE */}
        <View style={styles.card}>
          <Text style={styles.label}>How often satellite data updates</Text>
          <Controller
            control={control}
            name="TIME_TO_UPDATE"
            rules={{
              validate: value => validateNumber(value, SETTINGS_OPTIONS.TIME_TO_UPDATE.min, SETTINGS_OPTIONS.TIME_TO_UPDATE.max)
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <IntegerInput
                value={value}
                onChange={onChange}
                min={SETTINGS_OPTIONS.TIME_TO_UPDATE.min}
                max={SETTINGS_OPTIONS.TIME_TO_UPDATE.max}
                error={error?.message}
                unit="hours"
                placeholder="Hours"
              />
            )}
          />
        </View>

        {/* DAYS_TO_LOOK_AHEAD */}
        <View style={styles.card}>
          <Text style={styles.label}>Days ahead to calculate passes for</Text>
          <Controller
            control={control}
            name="DAYS_TO_LOOK_AHEAD"
            rules={{
              validate: value => validateNumber(value, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max)
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <IntegerInput
                value={value}
                onChange={onChange}
                min={SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min}
                max={SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max}
                error={error?.message}
                unit="days"
                placeholder="Days"
              />
            )}
          />
        </View>

        {/* PREDICTION QUALITY OPTIONS */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.label}>Satellite Pass Prediction Quality</Text>
            <TouchableOpacity onPress={() => setShowStepModal(true)} style={{ padding: 4, marginTop: -10 }}>
              <MaterialIcons name="info-outline" size={22} color="#bfc8e6" />
            </TouchableOpacity>
          </View>
          <Controller
            control={control}
            name="PREDICTION_QUALITY"
            render={({ field: { value, onChange } }) => {
              const options = SETTINGS_OPTIONS.PREDICTION_QUALITY;
              const rows = [];
              for (let i = 0; i < options.length; i += 2) {
                rows.push(options.slice(i, i + 2));
              }
              return (
                <View style={{ gap: 8 }}>
                  {rows.map((row, rowIdx) => (
                    <View key={rowIdx} style={{ flexDirection: 'row', gap: 8 }}>
                      {row.map(option => (
                        <TouchableOpacity
                          key={option}
                          style={[styles.optionButton, value === option && styles.optionButtonActive, { flex: 1 }]}
                          onPress={() => {
                            if (option === "Fast") {
                              Alert.alert(
                                "Warning",
                                "Fast mode uses a larger time step (100 seconds) which may create degenerate passes."
                              );
                            }
                            onChange(option);
                          }}
                        >
                          <Text style={[styles.optionText, value === option && styles.optionTextActive]}>
                            {option}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ))}
                </View>
              );
            }}
          />
        </View>

        {/* MIN_ELEVATION */}
        <View style={styles.card}>
          <Text style={styles.label}>Minimum Elevation</Text>
          <Controller
            control={control}
            name="MIN_ELEVATION"
            rules={{
              validate: value => validateNumber(value, SETTINGS_OPTIONS.MIN_ELEVATION.min, SETTINGS_OPTIONS.MIN_ELEVATION.max)
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <IntegerInput
                value={value}
                onChange={onChange}
                min={SETTINGS_OPTIONS.MIN_ELEVATION.min}
                max={SETTINGS_OPTIONS.MIN_ELEVATION.max}
                error={error?.message}
                unit="degrees"
                placeholder="Degrees"
              />
            )}
          />
        </View>

        {/* LOCATION MODE & LOCATION FIELDS */}
        <View style={styles.card}>
          <Text style={styles.label}>Location Mode</Text>
          <Controller
            control={control}
            name="LOCATION_MODE"
            render={({ field: { value, onChange } }) => (
              <View style={styles.buttonColumn}>
                {SETTINGS_OPTIONS.LOCATION_MODE.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionButton, value === option && styles.optionButtonActive]}
                    onPress={async () => {
                      if (option === "LiveTracking" || option === "LiveTrackingCustomAltitude") {
                        const { status } = await LocationServices.requestForegroundPermissionsAsync();
                        if (status !== "granted") {
                          Alert.alert(
                            "Location Permission Denied",
                            "Live tracking requires location access. Reverting to Custom Location.",
                            [{ text: "OK" }]
                          );
                          onChange("CustomLocation");
                          return;
                        }
                      }
                      onChange(option);
                    }}
                  >
                    <Text style={[styles.optionText, value === option && styles.optionTextActive]}>
                      {option === "LiveTracking" ? "Live Tracking"
                      : option === "LiveTrackingCustomAltitude" ? "Live Tracking + Custom Altitude"
                      : option === "CustomLocation" ? "Custom Location"
                      : option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />

          {/* Conditional location fields - now using watch for immediate updates */}
          {(() => {
            const locationMode = watch("LOCATION_MODE");
            if (locationMode === "CustomLocation") {
              return (
                <View style={[styles.locationRow, styles.locationInputsSpacing]}>
                  {(["LATITUDE", "LONGITUDE", "ALTITUDE"] as const).map(field => (
                    <View key={field} style={{ flex: 1 }}>
                      <Text style={[styles.inputLabel, styles.label]}>{field.charAt(0) + field.slice(1).toLowerCase()}</Text>
                      <Controller
                        control={control}
                        name={`LOCATION.${field}` as const}
                        rules={{
                          validate: value => validateNumber(value, SETTINGS_OPTIONS.LOCATION[field].min, SETTINGS_OPTIONS.LOCATION[field].max)
                        }}
                        render={({ field: { value, onChange }, fieldState: { error } }) => (
                          <NumericInput
                            value={value}
                            onChange={onChange}
                            min={SETTINGS_OPTIONS.LOCATION[field].min}
                            max={SETTINGS_OPTIONS.LOCATION[field].max}
                            error={error?.message}
                            unit={field === "ALTITUDE" ? "m" : "°"}
                            placeholder={field === "ALTITUDE" ? "Altitude" : field.charAt(0) + field.slice(1).toLowerCase()}
                          />
                        )}
                      />
                    </View>
                  ))}
                </View>
              );
            }
            if (locationMode === "LiveTrackingCustomAltitude") {
              return (
                <View style={[styles.locationRow, styles.locationInputsSpacing, { justifyContent: "center" }]}> 
                  <View style={styles.customAltitudeBox}>
                    <Text style={[styles.inputLabel, styles.label]}>Altitude</Text>
                    <Controller
                      control={control}
                      name="CUSTOM_ALTITUDE"
                      rules={{
                        validate: value => validateNumber(value ?? "", SETTINGS_OPTIONS.LOCATION.ALTITUDE.min, SETTINGS_OPTIONS.LOCATION.ALTITUDE.max)
                      }}
                      render={({ field: { value, onChange }, fieldState: { error } }) => (
                        <NumericInput
                          value={value ?? ""}
                          onChange={onChange}
                          min={SETTINGS_OPTIONS.LOCATION.ALTITUDE.min}
                          max={SETTINGS_OPTIONS.LOCATION.ALTITUDE.max}
                          error={error?.message}
                          placeholder="Altitude"
                          unit="m"
                        />
                      )}
                    />
                  </View>
                </View>
              );
            }
            return null;
          })()}
        </View>

        {/* MOBILE DATA OPTIONS */}
        <View style={styles.card}>
          <Text style={styles.label}>Fetch satellite data over mobile network</Text>
          <Controller
            control={control}
            name="MOBILE_DATA"
            render={({ field: { value, onChange } }) => (
              <View style={styles.buttonRow}>
                {SETTINGS_OPTIONS.MOBILE_DATA.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionButton, value === option && styles.optionButtonActive]}
                    onPress={() => onChange(option)}
                  >
                    <Text style={[styles.optionText, value === option && styles.optionTextActive]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />
        </View>

        {/* API_URL */}
        <View style={styles.card}>
          <Text style={styles.label}>API_URL</Text>
          <Controller
            control={control}
            name="API_URL"
            render={({ field: { value } }) => (
              <TextInput style={styles.input} value={value} editable={false} />
            )}
          />
        </View>
      </ScrollView>

      {/* Static Save Button at the bottom */}
      <View style={styles.footerContainer}>
        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: isValid ? "#4CAF50" : "#888" }
          ]}
          onPress={handleSubmit(onSubmit)}
          disabled={!isValid}
        >
          <Text style={styles.saveButtonText}>Save Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Modal and overlay rendered as siblings at root level, modal after overlay for stacking */}
      {showStepModal && (
        <View style={styles.modalRoot} pointerEvents="box-none">
          <TouchableWithoutFeedback onPress={() => setShowStepModal(false)}>
            <View style={styles.fullScreenModalOverlay} />
          </TouchableWithoutFeedback>
          <View style={styles.absoluteModalContent}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12, color: '#EEE' }}>Prediction Quality Step Sizes</Text>
            {Object.entries(predictionStepSizes).map(([quality, step]) => (
              <Text key={quality} style={{ fontSize: 16, color: '#CCC', marginBottom: 6 }}>
                <Text style={{ fontWeight: 'bold', color: '#FFF' }}>{quality}:</Text> {step}
              </Text>
            ))}
            <TouchableOpacity onPress={() => setShowStepModal(false)} style={styles.closeModalButton}>
              <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 16 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    justifyContent: 'flex-start',
    alignItems: 'stretch',
  },
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 24, textAlign: "center" },
  card: { backgroundColor: "#1B263B", padding: 16, borderRadius: 12, marginBottom: 16 },
  label: { fontSize: 16, fontWeight: "600", marginBottom: 8, color: "#EEE" },
  input: { borderWidth: 1, borderColor: "#444", borderRadius: 8, padding: 10, color: "#FFF", backgroundColor: "#2A2B38" },
  locationRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  locationInputsSpacing: { marginTop: 16 },
  inputLabel: { marginBottom: 4, fontSize: 14, fontWeight: "500" },
  customAltitudeBox: {
    width: '33%',
    alignSelf: 'center',
  },
  buttonRow: { flexDirection: "row", gap: 12 },
  buttonColumn: { flexDirection: "column", gap: 8 },
  optionButton: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: "#444", alignItems: "center" },
  optionButtonActive: { backgroundColor: "#BFC5D6" },
  optionText: { color: "#CCC", fontWeight: "600" },
  optionTextActive: { color: "#FFF" },
  saveButton: {
    marginTop: 0,
    backgroundColor: "#BFC5D6",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    width: '100%',
  },
  saveButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  inputError: { borderColor: "red" },
  errorText: { color: "red", fontSize: 12, marginTop: 4 },
  fullScreenModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)', // more transparent
    zIndex: 1,
  },
  modalContent: {
    backgroundColor: '#222',
    padding: 24,
    borderRadius: 16,
    minWidth: 260,
    alignItems: 'center',
    elevation: 5,
  },
  absoluteModalContent: {
    position: 'absolute',
    left: '15%',
    right: '15%',
    top: 180,
    backgroundColor: '#222',
    padding: 20,
    borderRadius: 16,
    minWidth: 180,
    maxWidth: 350,
    alignItems: 'center',
    elevation: 5,
    zIndex: 2,
  },
  closeModalButton: {
    marginTop: 16,
    backgroundColor: '#BFC5D6',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  headerContainer: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: 'transparent', 
  },
  headerDesc: {
    fontSize: 14,
    color: '#bfc8e6',
    textAlign: 'left',
    marginBottom: 18,
    marginTop: 0,

  },
  safeArea: {
    flex: 1,
    backgroundColor: "#18213B",
    paddingTop: 50,
  },
  footerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#18213B',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#26334d',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
});
