import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import {FavouriteSatellites, SatelliteCatalogue, Satellites} from "@/DB/schema";
import {eq, inArray} from "drizzle-orm";


class numbe {
}

export async function toggleFavouriteSatellite(noradID: number, db : ExpoSQLiteDatabase) {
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
    db.insert(FavouriteSatellites).values({ noradId: noradID }).run();
    return true;
  }
}


export function getAllFavouriteSatellites(db : ExpoSQLiteDatabase) {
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

export function getAllFavouriteSatelliteIds(db: ExpoSQLiteDatabase) {
  const favourites = db
    .select({ noradId: Satellites.noradId })
    .from(Satellites)
    .innerJoin(
      FavouriteSatellites,
      eq(FavouriteSatellites.noradId, Satellites.noradId)
    )
    .all();

  // Map to a flat array of IDs
  return favourites ? new Set<number>(favourites.map(fav => fav.noradId)) : new Set<number>();
}



export function isSatelliteInFavourites(noradId: number, db: ExpoSQLiteDatabase) {
  const satellite = db
    .select()
    .from(FavouriteSatellites)
    .where(eq(FavouriteSatellites.noradId, noradId))
    .get();

  return !!satellite;
}


