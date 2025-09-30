CREATE TABLE `Satellites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`noradId` integer NOT NULL,
	`name` text NOT NULL,
	`tle1` text NOT NULL,
	`tle2` text NOT NULL,
	`wishToQuery` integer DEFAULT 1 NOT NULL,
	`lastUpdated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `Satellites_noradId_unique` ON `Satellites` (`noradId`);