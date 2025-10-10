PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_SatelliteCatalogue` (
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
INSERT INTO `__new_SatelliteCatalogue`("id", "object_name", "object_id", "norad_cat_id", "object_type", "ops_status_code", "owner", "launch_date", "launch_site", "decay_date", "period", "inclination", "apogee", "perigee", "rcs", "data_status_code", "orbit_center", "orbit_type") SELECT "id", "object_name", "object_id", "norad_cat_id", "object_type", "ops_status_code", "owner", "launch_date", "launch_site", "decay_date", "period", "inclination", "apogee", "perigee", "rcs", "data_status_code", "orbit_center", "orbit_type" FROM `SatelliteCatalogue`;--> statement-breakpoint
DROP TABLE `SatelliteCatalogue`;--> statement-breakpoint
ALTER TABLE `__new_SatelliteCatalogue` RENAME TO `SatelliteCatalogue`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `SatelliteCatalogue_norad_cat_id_unique` ON `SatelliteCatalogue` (`norad_cat_id`);