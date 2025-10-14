import {DEFAULT_USER_SETTINGS, USER_SETTINGS, validateSettings} from "@/types/Settings";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {recomputeAllPasses} from "@/hooks/useAppBackgroundUpdater";
import {ExpoSQLiteDrizzleDB} from "@/DB/Drizzle-Provider";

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


async function updateIfChangedLocation(
  OldSettings: USER_SETTINGS,
  NewSetting: USER_SETTINGS,
  db: ExpoSQLiteDrizzleDB
) {
  console.log("Old settings:", OldSettings);
  console.log("New settings:", NewSetting);

  // Case 1: Both are LiveTrackingCustomAltitude
  if (
    OldSettings.LOCATION_MODE === "LiveTrackingCustomAltitude" &&
    NewSetting.LOCATION_MODE === "LiveTrackingCustomAltitude"
  ) {
    if (OldSettings.CUSTOM_ALTITUDE !== NewSetting.CUSTOM_ALTITUDE) {
      console.log("Recomputing Live Tracking Custom Altitude change");
      await recomputeAllPasses(db);
      return;
    }
  }
  // Case 2: Both are CustomLocation
  else if (
    OldSettings.LOCATION_MODE === "CustomLocation" &&
    NewSetting.LOCATION_MODE === "CustomLocation"
  ) {
    // Deep compare location (latitude, longitude, altitude, etc.)
    const sameLocation =
      OldSettings.LOCATION.LATITUDE === NewSetting.LOCATION.LATITUDE &&
      OldSettings.LOCATION.LONGITUDE === NewSetting.LOCATION.LONGITUDE &&
      OldSettings.LOCATION.ALTITUDE === NewSetting.LOCATION.ALTITUDE;

    if (!sameLocation) {
      console.log("Recomputing Custom Location change");
      await recomputeAllPasses(db);
      return;
    }
  }

  // Case 3: Mode has changed entirely
  else if (OldSettings.LOCATION_MODE !== NewSetting.LOCATION_MODE) {
    console.log("Recomputing Mode Change");
    await recomputeAllPasses(db);
    return;
  }
}

async function updateIfChangedLookAheadTime(OldTime: number, NewTime: number, db : ExpoSQLiteDrizzleDB) {
    const result = OldTime !== NewTime;
    if (result){
        console.log("Days to look ahead has changed Recomputing")
        await recomputeAllPasses(db)
    }
}

export async function setSettings(newSettings: USER_SETTINGS, db : ExpoSQLiteDrizzleDB) {
    const OLD_SETTINGS = await getSettings();
    let valid = validateSettings(newSettings);
    console.log(newSettings);
    if (valid) {
        await AsyncStorage.setItem('userSettings', JSON.stringify(newSettings));
        await updateIfChangedLocation(OLD_SETTINGS, newSettings, db);
        await updateIfChangedLookAheadTime(OLD_SETTINGS.DAYS_TO_LOOK_AHEAD, newSettings.DAYS_TO_LOOK_AHEAD, db);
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