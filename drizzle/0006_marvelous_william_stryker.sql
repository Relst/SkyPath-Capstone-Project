CREATE TABLE `Favourites` (
	`norad_id` integer PRIMARY KEY NOT NULL,
	FOREIGN KEY (`norad_id`) REFERENCES `Satellites`(`noradId`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `Satellites` DROP COLUMN `wishToQuery`;