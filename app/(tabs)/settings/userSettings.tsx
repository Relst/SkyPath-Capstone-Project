import { SafeAreaView, Text, TextInput, View, Button, Alert, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { getSettings, setSettings} from "@/services/utils";
import {DEFAULT_USER_SETTINGS, SETTINGS_OPTIONS, USER_SETTINGS, validateSettings} from "@/types/Settings";

export default function UserSettings() {
  const [settings, setLocalSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);

  // Load user settings when screen focuses
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchSettings = async () => {
        try {
          const userSettings = await getSettings();
          if (isActive) {
            setLocalSettings(userSettings ?? DEFAULT_USER_SETTINGS);
          }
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

  // Helper to update nested settings
  const updateField = (key: keyof USER_SETTINGS, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const updateLocation = (key: keyof USER_SETTINGS["Location"], value: number) => {
    setLocalSettings(prev => ({
      ...prev,
      Location: { ...prev.Location, [key]: value }
    }));
  };

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      <Text style={styles.title}>User Settings</Text>

      {/* Refresh Method */}
      <Text style={styles.label}>Refresh Method</Text>
      {SETTINGS_OPTIONS.RefreshMethod.map(option => (
        <Button
          key={option}
          title={option}
          color={settings.RefreshMethod === option ? "green" : "gray"}
          onPress={() => updateField("RefreshMethod", option)}
        />
      ))}

      {/* Time to Update */}
      <Text style={styles.label}>Time to Update (hours)</Text>
      <TextInput
        keyboardType="numeric"
        style={styles.input}
        value={settings.TimeToUpdate.toString()}
        onChangeText={text => updateField("TimeToUpdate", Number(text))}
      />

      {/* Days to Look Ahead */}
      <Text style={styles.label}>Days to Look Ahead</Text>
      <TextInput
        keyboardType="numeric"
        style={styles.input}
        value={settings.DaysToLookAhead.toString()}
        onChangeText={text => updateField("DaysToLookAhead", Number(text))}
      />

      {/* Location */}
      <Text style={styles.label}>Location</Text>
      <TextInput
        keyboardType="numeric"
        style={styles.input}
        placeholder="Latitude"
        value={settings.Location.latitude.toString()}
        onChangeText={text => updateLocation("latitude", Number(text))}
      />
      <TextInput
        keyboardType="numeric"
        style={styles.input}
        placeholder="Longitude"
        value={settings.Location.longitude.toString()}
        onChangeText={text => updateLocation("longitude", Number(text))}
      />
      <TextInput
        keyboardType="numeric"
        style={styles.input}
        placeholder="Altitude"
        value={settings.Location.altitude.toString()}
        onChangeText={text => updateLocation("altitude", Number(text))}
      />

      <Button title="Save Settings" onPress={handleSave} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 16 },
  label: { marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 4, padding: 8, marginBottom: 8 }
});
