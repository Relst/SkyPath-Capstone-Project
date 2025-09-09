import {getApiUrl} from "@/services/settingServices";

/**
 * Fetch TLE data from Celestrak
 */
export async function fetchAllSatellites(): Promise<{ name: string, tle1: string, tle2: string, noradId: number }[]> {
  console.log('Fetching all active satellites from Celestrak...');

  const API_URL = await getApiUrl();

  const response = await fetch(API_URL);
  const text = await response.text();

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  console.log(`Total lines received: ${lines.length}`);

  const satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i];
    const tle1 = lines[i + 1];
    const tle2 = lines[i + 2];
    const noradId = parseInt(tle2.slice(2, 7)); // crude NORAD ID extract

    satellites.push({ name, tle1, tle2, noradId });
    if ((i / 3 + 1) <= 5) { // log first 5 satellites as a sample
      console.log(`Satellite ${i / 3 + 1}: ${name} (${noradId})`);
    }
  }

  console.log(`Fetched ${satellites.length} satellites in total`);
  return satellites;
}

/**
 * Fetch TLE data for specific NORAD IDs from Celestrak
 * If there are more than 50 IDs, fetch all satellites and filter locally.
 */
export async function fetchSatellitesById(
  noradIds: number[]
): Promise<{ name: string; tle1: string; tle2: string; noradId: number }[]> {
  console.log('Fetching satellites for NORAD IDs:', noradIds);

  // Handle the "too many IDs" case
  if (noradIds.length > 50) {
    console.log(`Too many IDs (${noradIds.length}), fetching all satellites and filtering...`);
    const allSatellites = await fetchAllSatellites(); // Make sure this returns {name, tle1, tle2, noradId}[]
    const filtered = allSatellites.filter(s => noradIds.includes(s.noradId));
    console.log(`Filtered to ${filtered.length} satellites matching requested IDs`);
    return filtered;
  }

  const satellites: { name: string; tle1: string; tle2: string; noradId: number }[] = [];

  for (const id of noradIds) {
    try {
      console.log(`Fetching NORAD ID ${id}...`);
      const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${encodeURIComponent(id)}&FORMAT=TLE`;
      const response = await fetch(url);
      const text = await response.text();

      const lines = text
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);

      if (lines.length >= 3) {
        const [name, tle1, tle2] = lines;
        satellites.push({ name, tle1, tle2, noradId: id });
        console.log(`Fetched: ${name} (${id})`);
      } else {
        console.warn(`No TLE data found for NORAD ID ${id}`);
      }
    } catch (err) {
      console.error(`Failed to fetch satellite ${id}:`, err);
    }
  }

  console.log(`Fetched ${satellites.length} satellites out of requested ${noradIds.length}`);
  return satellites;
}
