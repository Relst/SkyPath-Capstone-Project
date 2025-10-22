import { ExpoSQLiteDrizzleDB } from "@/DB/Drizzle-Provider";
import { recomputeAllPasses, refreshFavouritePasses } from "@/hooks/useAppBackgroundUpdater";
import { DEFAULT_USER_SETTINGS, USER_SETTINGS, validateSettings } from "@/types/Settings";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useBackgroundStore} from "@/stores/backgroundStores";

export async function getSettings(): Promise<USER_SETTINGS> {
    let settingsString = await AsyncStorage.getItem('userSettings');
    if (settingsString !== null) {
        let parsed = JSON.parse(settingsString);
        //console.log(parsed);
        let valid = validateSettings(parsed)
        //valid ? console.log("Settings loaded and valid.") : console.log("Settings loaded but invalid, loading defaults.");
        return valid ? parsed : DEFAULT_USER_SETTINGS;

    } else {
        console.log("Settings not found, loading defaults and setting as default.");
        await AsyncStorage.setItem('userSettings', JSON.stringify(DEFAULT_USER_SETTINGS))
        return DEFAULT_USER_SETTINGS;
    }
}


async function updateIfSettingsChanged(
  OldSettings: USER_SETTINGS,
  NewSettings: USER_SETTINGS,
  db: ExpoSQLiteDrizzleDB,
  setModal?: ((visible: boolean) => void),
  setName?: (name: string) => void
) {
  console.log("Old settings:", OldSettings);
  console.log("New settings:", NewSettings);

  // Case 1: Both are LiveTrackingCustomAltitude
  if (
    OldSettings.LOCATION_MODE === "LiveTrackingCustomAltitude" &&
    NewSettings.LOCATION_MODE === "LiveTrackingCustomAltitude"
  ) {
    if (OldSettings.CUSTOM_ALTITUDE !== NewSettings.CUSTOM_ALTITUDE) {
      console.log("Recomputing Live Tracking Custom Altitude change");
      if (setName) setName("Recomputing Passes for Altitude Change");
      if (setModal) setModal(true);
      await recomputeAllPasses(db);
      if (setModal) setModal(false);
      return;
    }
  }
  // Case 2: Both are CustomLocation
  else if (
    OldSettings.LOCATION_MODE === "CustomLocation" &&
    NewSettings.LOCATION_MODE === "CustomLocation"
  ) {
    const sameLocation =
      OldSettings.LOCATION.LATITUDE === NewSettings.LOCATION.LATITUDE &&
      OldSettings.LOCATION.LONGITUDE === NewSettings.LOCATION.LONGITUDE &&
      OldSettings.LOCATION.ALTITUDE === NewSettings.LOCATION.ALTITUDE;

    if (!sameLocation) {
      console.log("Recomputing Custom Location change");
      if (setName) setName("Recomputing Passes for Custom Location Change");
      if (setModal) setModal(true);
      await recomputeAllPasses(db);
      if (setModal) setModal(false);
      return;
    }
  }
  // Case 3: Mode has changed entirely
  else if (OldSettings.LOCATION_MODE !== NewSettings.LOCATION_MODE) {
    if (OldSettings.LOCATION_MODE === 'CustomLocation') {
        await useBackgroundStore.getState().startWatchingLocation();
        console.log("Location subscription is now",useBackgroundStore.getState().locationSubscription);
    }
    else if (NewSettings.LOCATION_MODE === "CustomLocation") {
        await useBackgroundStore.getState().stopWatchingLocation();
        if (setName) setName("Recomputing Passes for Custom Location Change");
          if (setModal) setModal(true);
          await recomputeAllPasses(db);
          if (setModal) setModal(false);
        console.log("Location subscription is now",useBackgroundStore.getState().locationSubscription);
    }
  }

  // Check for minimum elevation change (requires full recompute)
  if (OldSettings.MIN_ELEVATION !== NewSettings.MIN_ELEVATION) {
    console.log("Recomputing due to MinElevation change");
    if (setName) setName("Recomputing Passes for Elevation Change");
    if (setModal) setModal(true);
    await recomputeAllPasses(db);
    if (setModal) setModal(false);
    return;
  }

  if (OldSettings.PREDICTION_QUALITY !== NewSettings.PREDICTION_QUALITY) {
      console.log("Recomputing Passes for PREDICTION_QUALITY");
      if (setName) setName("Recomputing Passes for PREDICTION Change");
      if (setModal) setModal(true);
      await recomputeAllPasses(db);
      if (setModal) setModal(false);
      return;
  }

  // Check for days to look ahead change (only needs refresh - adjust time window)
  if (OldSettings.DAYS_TO_LOOK_AHEAD !== NewSettings.DAYS_TO_LOOK_AHEAD) {
    console.log("Days to look ahead has changed, refreshing");
    if (setName) setName("Refreshing Passes for Look Ahead Time Change");
    if (setModal) setModal(true);
    await refreshFavouritePasses(db);
    if (setModal) setModal(false);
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
        await updateIfSettingsChanged(OLD_SETTINGS, newSettings, db, setCalculating, setName);
        if (setCalculating) setCalculating(true);
        if (setName) setName("Success")
        if (setCalculating) setTimeout(() => {setCalculating(false);}, 500);
    }
    else{
        throw new Error("Invalid settings: validation failed")
    }

}

export async function getApiUrl(): Promise<string> {
    let settings = await getSettings();
    return settings.API_URL;
}