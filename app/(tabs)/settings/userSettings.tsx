// UserSettings.tsx
import { SafeAreaView, Text, TextInput, View, TouchableOpacity, Alert, StyleSheet, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  REFRESH,
  SETTINGS_OPTIONS,
  USER_SETTINGS,
  DEFAULT_USER_SETTINGS,
  validateSettings
} from "@/types/Settings";
import { getSettings, setSettings } from "@/services/settingServices";

export default function UserSettings() {
  const [settings, setLocalSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchSettings = async () => {
        try {
          const userSettings = await getSettings();
          if (isActive) setLocalSettings(userSettings ?? DEFAULT_USER_SETTINGS);
        } catch (err) {
          console.error("Failed to load settings:", err);
        }
      };
      fetchSettings();
      return () => { isActive = false; };
    }, [])
  );

  const handleSave = async () => {
    if (!validateSettings(settings)) {
      Alert.alert("Invalid settings", "Please check your settings and try again.");
      return;
    }
    try {
      await setSettings(settings);
      Alert.alert("Success", "Settings saved successfully!");
    } catch (err) {
      console.error("Failed to save settings:", err);
      Alert.alert("Error", "Failed to save settings.");
    }
  };

  const clampNumber = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>User Settings</Text>

        {/* REFRESH_METHOD */}
        <View style={styles.card}>
          <Text style={styles.label}>REFRESH_METHOD</Text>
          <View style={styles.buttonRow}>
            {SETTINGS_OPTIONS.REFRESH_METHOD.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionButton,
                  settings.REFRESH_METHOD === option && styles.optionButtonActive
                ]}
                onPress={() => setLocalSettings(prev => ({ ...prev, REFRESH_METHOD: option }))}
              >
                <Text style={[
                  styles.optionText,
                  settings.REFRESH_METHOD === option && styles.optionTextActive
                ]}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* TIME_TO_UPDATE */}
        <View style={styles.card}>
          <Text style={styles.label}>TIME_TO_UPDATE (hours)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={settings.TIME_TO_UPDATE.toString()}
            onChangeText={text => {
              const n = Number(text);
              setLocalSettings(prev => ({
                ...prev,
                TIME_TO_UPDATE: clampNumber(n, SETTINGS_OPTIONS.TIME_TO_UPDATE.min, SETTINGS_OPTIONS.TIME_TO_UPDATE.max)
              }));
            }}
          />
        </View>

        {/* DAYS_TO_LOOK_AHEAD */}
        <View style={styles.card}>
          <Text style={styles.label}>DAYS_TO_LOOK_AHEAD</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={settings.DAYS_TO_LOOK_AHEAD.toString()}
            onChangeText={text => {
              const n = Number(text);
              setLocalSettings(prev => ({
                ...prev,
                DAYS_TO_LOOK_AHEAD: clampNumber(n, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.min, SETTINGS_OPTIONS.DAYS_TO_LOOK_AHEAD.max)
              }));
            }}
          />
        </View>

        {/* LOCATION */}
        <View style={styles.card}>
          <Text style={styles.label}>LOCATION</Text>
          <View style={styles.locationRow}>
            <TextInput
              style={styles.locationInput}
              keyboardType="numeric"
              placeholder="LATITUDE"
              value={settings.LOCATION.LATITUDE.toString()}
              onChangeText={text => {
                const n = Number(text);
                setLocalSettings(prev => ({
                  ...prev,
                  LOCATION: {
                    ...prev.LOCATION,
                    LATITUDE: clampNumber(n, SETTINGS_OPTIONS.LOCATION.LATITUDE.min, SETTINGS_OPTIONS.LOCATION.LATITUDE.max)
                  }
                }));
              }}
            />
            <TextInput
              style={styles.locationInput}
              keyboardType="numeric"
              placeholder="LONGITUDE"
              value={settings.LOCATION.LONGITUDE.toString()}
              onChangeText={text => {
                const n = Number(text);
                setLocalSettings(prev => ({
                  ...prev,
                  LOCATION: {
                    ...prev.LOCATION,
                    LONGITUDE: clampNumber(n, SETTINGS_OPTIONS.LOCATION.LONGITUDE.min, SETTINGS_OPTIONS.LOCATION.LONGITUDE.max)
                  }
                }));
              }}
            />
            <TextInput
              style={styles.locationInput}
              keyboardType="numeric"
              placeholder="ALTITUDE"
              value={settings.LOCATION.ALTITUDE.toString()}
              onChangeText={text => {
                const n = Number(text);
                setLocalSettings(prev => ({
                  ...prev,
                  LOCATION: {
                    ...prev.LOCATION,
                    ALTITUDE: clampNumber(n, SETTINGS_OPTIONS.LOCATION.ALTITUDE.min, SETTINGS_OPTIONS.LOCATION.ALTITUDE.max)
                  }
                }));
              }}
            />
          </View>
        </View>

        {/* API_URL */}
        <View style={styles.card}>
          <Text style={styles.label}>API_URL</Text>
          <TextInput style={styles.input} value={settings.API_URL} editable={false} />
        </View>

        {/* Save Button */}
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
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
  buttonRow: { flexDirection: "row", gap: 12 },
  optionButton: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: "#444", alignItems: "center" },
  optionButtonActive: { backgroundColor: "#4CAF50" },
  optionText: { color: "#CCC", fontWeight: "600" },
  optionTextActive: { color: "#FFF" },
  locationRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  locationInput: { flex: 1, borderWidth: 1, borderColor: "#444", borderRadius: 8, padding: 10, color: "#FFF", backgroundColor: "#2A2B38" },
  saveButton: { marginTop: 16, backgroundColor: "#4CAF50", paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  saveButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" }
});
