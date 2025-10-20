import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const Satellites = sqliteTable("Satellites", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  noradId: integer("noradId").notNull().unique(),
  name: text("name").notNull(),
  tle1: text("tle1").notNull(),
  tle2: text("tle2").notNull(),
  lastRequested: text("lastRequested").notNull(),
});
export type SatelliteType = typeof Satellites.$inferSelect;
export type SatelliteInsert = typeof Satellites.$inferInsert;

export const SatelliteCatalogue = sqliteTable("SatelliteCatalogue", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  objectName: text("object_name").notNull(),       // Satellite Name(s), R/B(1), R/B(2), DEB, PLAT ...
  objectId: text("object_id").notNull(),           // International Designator (YYYY-NNNAAA)
  noradCatId: integer("norad_cat_id").unique().notNull(),   // NORAD Catalog Number
  objectType: text("object_type").notNull(),       // PAY, R/B, DEB, UNK
  opsStatusCode: text("ops_status_code"), // Operational Status Code
  owner: text("owner"),                 // Ownership
  launchDate: text("launch_date"),      // Launch Date
  launchSite: text("launch_site"),      // Launch Site
  decayDate: text("decay_date"),        // Decay Date, if applicable
  period: real("period"),               // Orbital period [minutes]
  inclination: real("inclination"),     // Inclination [degrees]
  apogee: real("apogee"),               // Apogee Altitude [km]
  perigee: real("perigee"),             // Perigee Altitude [km]
  rcs: real("rcs"),                     // Radar Cross-Section [m2]
  dataStatusCode: text("data_status_code"), // NCE, NIE, NEA, or blank
  orbitCenter: text("orbit_center").notNull(),    // AS, CO, EA, ELx, EM, JU, MA, ME, MO, NE, PL, SA, SS, SU, UR, VE
  orbitType: text("orbit_type").notNull(),        // ORB, LAN, IMP, DOC, R/T
});

export type SatelliteCatalogueType = typeof SatelliteCatalogue.$inferSelect;
export type SatelliteCatalogueInsert = typeof SatelliteCatalogue.$inferInsert;

export const FavouriteSatellites = sqliteTable("Favourites", {
  noradId : integer("norad_id").primaryKey()
      .references(() => Satellites.noradId, { onDelete: "cascade" }),
})

export type FavouriteSatelliteInsert = typeof FavouriteSatellites.$inferInsert;
export type FavouriteSatelliteSelect = typeof FavouriteSatellites.$inferSelect;

export const FavouriteSatellitePasses = sqliteTable("FavouriteSatellitePasses", {
  noradId: integer("norad_id")
    .notNull()
    .references(() => FavouriteSatellites.noradId, { onDelete: "cascade" }),
  aos: text("aos").notNull(),
  los: text("los").notNull(),
  aos0: text("aos0").notNull(),
  los0: text("los0").notNull(),
  maxElevation: real("max_elevation").notNull(),
  maxElevationTime: text("max_elevation_time").notNull(),
  duration: real("duration").notNull(),
}, (table) => [
  primaryKey({ columns: [table.noradId, table.aos] }),
]);

export type FavouriteSatellitePass = typeof FavouriteSatellitePasses.$inferSelect;
export type FavouriteSatellitePassInsert = typeof FavouriteSatellitePasses.$inferInsert;