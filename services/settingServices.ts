import {DEFAULT_USER_SETTINGS, USER_SETTINGS, validateSettings} from "@/types/Settings";
import AsyncStorage from "@react-native-async-storage/async-storage";

export async function getSettings(): Promise<USER_SETTINGS> {
    let settingsString = await AsyncStorage.getItem('userSettings');
    if (settingsString !== null) {
        let parsed = JSON.parse(settingsString);
        //console.log(parsed);
        let valid = validateSettings(parsed)
        //valid ? console.log("Settings loaded and valid.") : console.log("Settings loaded but invalid, loading defaults.");
        return valid ? parsed : DEFAULT_USER_SETTINGS;

    } else {
        console.log("Settings not found, loading defaults.");
        return DEFAULT_USER_SETTINGS;
    }
}

export async function setSettings(newSettings: USER_SETTINGS) {
    let valid = validateSettings(newSettings);
    console.log(newSettings);
    if (valid) {
        await AsyncStorage.setItem('userSettings', JSON.stringify(newSettings));
        console.log("Settings saved.");
    }
    else{
        throw new Error("Invalid settings: validation failed")
    }
}

export async function getApiUrl(): Promise<string> {
    let settings = await getSettings();
    return settings.API_URL;
}