import AsyncStorage from '@react-native-async-storage/async-storage';

const LIST_OF_SATELLITES = [
  { name: 'FLYING LAPTOP', id: '40967' },
  { name: 'ISS (ZARYA)', id: '25544' },
  { name: 'QUBE', id: '60476' },
  { name: 'CUBEL', id: '47448' },
  { name: 'AJISAI (EGS)', id: '22576' },
];
 // For now only use these examples

/**
This method has issues in which we may get multiple satellites for a singular query...
 */
//async function fetchTLEByNAME(name: string) {
//  const url = `https://celestrak.org/NORAD/elements/gp.php?NAME=${encodeURIComponent(name)}&FORMAT=TLE`;
//
//  const res = await fetch(url);
//  if (!res.ok) throw new Error(`Failed to fetch ${name}`);
//  return await res.text();
//}

async function fetchTLEByID(noradID: string) {
  const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${encodeURIComponent(noradID)}&FORMAT=TLE`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch NORAD ID ${noradID}`);
  return await res.text();
}



/**
 * Parse raw TLE text into an object { id, name, line1, line2 }
 */
function parseTLE(name: string, tleText: string) {
  const lines = tleText.trim().split('\n');
  if (lines.length < 2) throw new Error(`Invalid TLE for ${name}`);

  // If tleText includes name line, adjust accordingly
  let line1: string, line2: string, satName: string;
  if (lines.length === 3) {
    satName = lines[0].trim();
    line1 = lines[1].trim();
    line2 = lines[2].trim();
  } else {
    satName = name;
    line1 = lines[0].trim();
    line2 = lines[1].trim();
  }

  return {
    id: line1.split(' ')[1], // Extract NORAD ID from line 1
    name: satName,
    line1,
    line2,
  };
}



/**
 * Fetch and save all satellites to AsyncStorage
 */
export async function queryAndSaveSatellites() {
  for (const sat of LIST_OF_SATELLITES) {
    try {
      const tleText = await fetchTLEByID(sat.id);
      const satObj = parseTLE(sat.name, tleText);
      await AsyncStorage.setItem(`satellite:${satObj.id}`, JSON.stringify(satObj));
    } catch (err) {
      console.error(`Error saving ${sat.name}:`, err);
    }
  }
}