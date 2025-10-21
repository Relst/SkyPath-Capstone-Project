import { ExpoSQLiteDrizzleDB } from "@/DB/Drizzle-Provider";
import { FavouriteSatellites, Satellites } from "@/DB/schema";
import { eq, inArray } from "drizzle-orm";
import {Alert} from "react-native";

export async function addBackFavouriteSatellites(
  noradIds: number[],
  db: ExpoSQLiteDrizzleDB
) {
  // Get existing NORAD IDs from parent Satellites table
  const existing = db
    .select({ noradId: Satellites.noradId })
    .from(Satellites)
    .where(inArray(Satellites.noradId,noradIds))
    .all()
    .map(row => row.noradId);

  console.log("Existing Favourites: ",existing);
  for (const noradId of existing) {
    db
      .insert(FavouriteSatellites)
      .values({ noradId })
      .onConflictDoNothing()
      .run();
  }
}

const MAX_NUMBER_OF_FAVOURITES = 20;

export async function toggleFavouriteSatellite(noradID: number, db : ExpoSQLiteDrizzleDB) {
  const existing = db
    .select()
    .from(FavouriteSatellites)
    .where(eq(FavouriteSatellites.noradId, noradID))
    .get();

  if (existing) {
    // If already favourite, remove
    db.delete(FavouriteSatellites).where(eq(FavouriteSatellites.noradId, noradID)).run();
    return false; // not favourite anymore
  } else {

    await db.transaction(async (tx) => {
      const count = await tx.$count(FavouriteSatellites);
      if (count >= MAX_NUMBER_OF_FAVOURITES) {
        Alert.alert(
        "Unable To Add More Favourites.",
        `Cannot track more than ${MAX_NUMBER_OF_FAVOURITES} satellites' passes at a time. Please remove some favourite satellites before trying again.`,
        [{ text: "OK" }]
      );
      return false;
      }
      tx.insert(FavouriteSatellites).values({ noradId: noradID }).run();
      return true;
    });
  }
}


export function getAllFavouriteSatellites(db : ExpoSQLiteDrizzleDB) {
  // Join favourites with Satellites table to get full satellite info
  const favourites = db
    .select({
      name: Satellites.name,
      noradId: Satellites.noradId,
    })
    .from(Satellites)
    .innerJoin(
      FavouriteSatellites,
      eq(FavouriteSatellites.noradId, Satellites.noradId)
    )
    .all();
  return favourites ?? [];
}

export function getAllFavouriteSatelliteIds(db: ExpoSQLiteDrizzleDB) {
  const favourites = db
    .select({ noradId: FavouriteSatellites.noradId })
    .from(FavouriteSatellites)
    .all();

  // Map to a flat array of IDs
  return favourites ? new Set<number>(favourites.map(fav => fav.noradId)) : new Set<number>();
}



export function isSatelliteInFavourites(noradId: number, db: ExpoSQLiteDrizzleDB) {
  const satellite = db
    .select()
    .from(FavouriteSatellites)
    .where(eq(FavouriteSatellites.noradId, noradId))
    .get();

  return !!satellite;
}


