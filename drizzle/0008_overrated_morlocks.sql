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
