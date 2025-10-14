CREATE TABLE `FavouriteSatellitePasses` (
	`norad_id` integer NOT NULL,
	`aos` text NOT NULL,
	`los` text NOT NULL,
	`max_elevation` real NOT NULL,
	`max_elevation_time` text NOT NULL,
	`duration` real NOT NULL,
	PRIMARY KEY(`norad_id`, `aos`),
	FOREIGN KEY (`norad_id`) REFERENCES `Favourites`(`norad_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `Favourites` (
	`norad_id` integer PRIMARY KEY NOT NULL,
	FOREIGN KEY (`norad_id`) REFERENCES `Satellites`(`noradId`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `SatelliteCatalogue` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`object_name` text NOT NULL,
	`object_id` text NOT NULL,
	`norad_cat_id` integer NOT NULL,
	`object_type` text NOT NULL,
	`ops_status_code` text,
	`owner` text,
	`launch_date` text,
	`launch_site` text,
	`decay_date` text,
	`period` real,
	`inclination` real,
	`apogee` real,
	`perigee` real,
	`rcs` real,
	`data_status_code` text,
	`orbit_center` text NOT NULL,
	`orbit_type` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `SatelliteCatalogue_norad_cat_id_unique` ON `SatelliteCatalogue` (`norad_cat_id`);--> statement-breakpoint
CREATE TABLE `Satellites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`noradId` integer NOT NULL,
	`name` text NOT NULL,
	`tle1` text NOT NULL,
	`tle2` text NOT NULL,
	`lastRequested` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `Satellites_noradId_unique` ON `Satellites` (`noradId`);