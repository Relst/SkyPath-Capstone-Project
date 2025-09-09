import React, { useEffect, useState } from "react";
import { SafeAreaView, Text, TextInput, View, TouchableOpacity, ScrollView, StyleSheet, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { SETTINGS_OPTIONS, DEFAULT_USER_SETTINGS, USER_SETTINGS } from "@/types/Settings";
import { getSettings, setSettings } from "@/services/settingServices";

type NumericInputProps = {
  value: number | '';
  onChange: (val: number | string) => void;
  min: number;
  max: number;
  error?: string;
  placeholder?: string;
};

const NumericInput = ({ value, onChange, min, max, error, placeholder }: NumericInputProps) => (
  <View style={{ marginBottom: 8 }}>
    <TextInput
      style={[styles.input, error && styles.inputError]}
      keyboardType="numeric"
      placeholder={placeholder}
      value={value.toString()}
      onChangeText={val => {
        if (val === '') return onChange('');
        const n = Number(val);
        onChange(isNaN(n) ? val : n);
      }}
    />
    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
);

export default function UserSettings() {
  const [initialSettings, setInitialSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);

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

  const { control, handleSubmit, reset, formState: { errors, isValid } } = useForm({
    defaultValues: initialSettings,
    mode: "onChange",
  });

  useEffect(() => {
    reset(initialSettings);
  }, [initialSettings]);

  const onSubmit = async (data: USER_SETTINGS) => {
    try {
      await setSettings(data);
      Alert.alert("Success", "Settings saved!");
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
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>User Settings</Text>

        {/* REFRESH_METHOD */}
        <View style={styles.card}>
          <Text style={styles.label}>REFRESH_METHOD</Text>
          <Controller
            control={control}
            name="REFRESH_METHOD"
            render={({ field: { value, onChange } }) => (
              <View style={styles.buttonRow}>
                {SETTINGS_OPTIONS.REFRESH_METHOD.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionButton, value === option && styles.optionButtonActive]}
                    onPress={() => onChange(option)}
                  >
                    <Text style={[styles.optionText, value === option && styles.optionTextActive]}>{option}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />
        </View>

        {/* TIME_TO_UPDATE */}
        <View style={styles.card}>
          <Text style={styles.label}>TIME_TO_UPDATE (hours)</Text>
          <Controller
            control={control}
            name="TIME_TO_UPDATE"
            rules={{
              validate: value => validateNumber(value, SETTINGS_OPTIONS.TIME_TO_UPDATE.min, SETTINGS_OPTIONS.TIME_TO_UPDATE.max)
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <NumericInput
                value={value}
                onChange={onChange}
                min={SETTINGS_OPTIONS.TIME_TO_UPDATE.min}
                max={SETTINGS_OPTIONS.TIME_TO_UPDATE.max}
                error={error?.message}
              />
            )}
          />
        </View>

        {/* DAYS_TO_LOOK_AHEAD */}
        <View style={styles.card}>
          <Text style={styles.label}>DAYS_TO_LOOK_AHEAD</Text>
          <Controller
            control={control}
            name="DAYS_TO_LOOK_AHEAD"
            rules={{
              validate: value => validateNumber(value, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max)
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <NumericInput
                value={value}
                onChange={onChange}
                min={SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min}
                max={SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max}
                error={error?.message}
              />
            )}
          />
        </View>

        {/* LOCATION */}
        <View style={styles.card}>
          <Text style={styles.label}>LOCATION</Text>
          <View style={styles.locationRow}>
            {(["LATITUDE", "LONGITUDE", "ALTITUDE"] as const).map(field => (
              <Controller
                key={field}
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
                    placeholder={field}
                  />
                )}
              />
            ))}
          </View>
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

        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: isValid ? "#4CAF50" : "#888" } // green if valid, gray if invalid
          ]}
          onPress={handleSubmit(onSubmit)}
          disabled={!isValid}
        >
          <Text style={styles.saveButtonText}>Save Settings</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 24, textAlign: "center" },
  card: { backgroundColor: "#1E1F28", padding: 16, borderRadius: 12, marginBottom: 16 },
  label: { fontSize: 16, fontWeight: "600", marginBottom: 8, color: "#EEE" },
  input: { borderWidth: 1, borderColor: "#444", borderRadius: 8, padding: 10, color: "#FFF", backgroundColor: "#2A2B38" },
  locationRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  buttonRow: { flexDirection: "row", gap: 12 },
  optionButton: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: "#444", alignItems: "center" },
  optionButtonActive: { backgroundColor: "#4CAF50" },
  optionText: { color: "#CCC", fontWeight: "600" },
  optionTextActive: { color: "#FFF" },
  saveButton: { marginTop: 16, backgroundColor: "#4CAF50", paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  saveButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  inputError: { borderColor: "red" },
  errorText: { color: "red", fontSize: 12, marginTop: 4 },
});
