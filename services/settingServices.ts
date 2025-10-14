import {DEFAULT_USER_SETTINGS, USER_SETTINGS, validateSettings} from "@/types/Settings";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {recomputeAllPasses, refreshFavouritePasses} from "@/hooks/useAppBackgroundUpdater";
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
  db: ExpoSQLiteDrizzleDB,
  setModal? : ((visible: boolean) => void),
  setName? : (name: string) => void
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
      if (setModal) setModal(true)
      if (setName) setName("Recomputing Passes for Altitude Change")
      await recomputeAllPasses(db);
      if (setModal) setModal(false)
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
      if (setName) setName("Recomputing Passes for Custom Location Change")
      if (setModal) setModal(true)
      await recomputeAllPasses(db);
      if (setModal) setModal(false)
      return;
    }
  }

  // Case 3: Mode has changed entirely
  else if (OldSettings.LOCATION_MODE !== NewSetting.LOCATION_MODE) {
    console.log("Recomputing Mode Change");
    if (setName) setName("Recomputing Passes for Location Mode Change")
    if (setModal) setModal(true);
    await recomputeAllPasses(db);
    if (setModal) setModal(false)
    return;
  }
}

async function updateIfChangedLookAheadTime(OldTime: number,
                                            NewTime: number,
                                            db : ExpoSQLiteDrizzleDB,
                                            setModal? : (visible: boolean) => void,
                                            setName? : (name: string) => void){
    const result = OldTime !== NewTime;
    if (result){
        console.log("Days to look ahead has changed Recomputing")
        if (setName) setName("Recomputing Passes for Look Ahead Time Change")
        if (setModal) setModal(true);
        await refreshFavouritePasses(db)
        if (setModal) setModal(false);

    }
}

export async function setSettings(newSettings: USER_SETTINGS, db : ExpoSQLiteDrizzleDB,
                                  setCalculating? : (calculating: boolean) => void,
                                  setName? : (name: string) => void
) {
    const OLD_SETTINGS = await getSettings();
    let valid = validateSettings(newSettings);
    console.log(newSettings);
    if (valid) {
        await AsyncStorage.setItem('userSettings', JSON.stringify(newSettings));
        await updateIfChangedLocation(OLD_SETTINGS, newSettings, db, setCalculating, setName);
        await updateIfChangedLookAheadTime(OLD_SETTINGS.DAYS_TO_LOOK_AHEAD,
            newSettings.DAYS_TO_LOOK_AHEAD, db, setCalculating, setName);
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