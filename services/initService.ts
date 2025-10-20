import { loadSettings } from "@/services/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";


export async function initApp() {
  console.log("Initializing app...");
  await loadAsyncItems().then(() => console.log("Loaded Async Items"));
  return true;
}

export async function loadAsyncItems() {
  loadSettings().then((settings) => console.log("Settings loaded:", settings));

  const lastUpdatedStr = await AsyncStorage.getItem("SatCat_LastUpdated");

  if (!lastUpdatedStr) {
    console.log("No previous Satellite Catalogue update time found, initializing...");
    const time = Date.now() - 30 * 24 * 60 * 60 * 1000; // 30 days ago
    await AsyncStorage.setItem("SatCat_LastUpdated", String(time));
    console.log("Satellite Catalogue initialized at:", new Date(time).toLocaleString());
  } else {
    const lastUpdated = Number(lastUpdatedStr);
    console.log(
      "Last Satellite Catalogue update time:",
      new Date(lastUpdated).toLocaleString()
    );
  }


  return true;
}

export async function RunStartupLogic(){
  const status = await loadAsyncItems();
  if (status){
    console.log("Successfully ran startup logic")
  }else{
    console.log("Error encountered during startup logic")
  }
}
