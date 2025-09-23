PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_Satellites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`noradId` integer NOT NULL,
	`name` text NOT NULL,
	`tle1` text NOT NULL,
	`tle2` text NOT NULL,
	`wishToQuery` integer DEFAULT 1 NOT NULL,
	`lastRequested` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_Satellites`("id", "noradId", "name", "tle1", "tle2", "wishToQuery", "lastRequested") SELECT "id", "noradId", "name", "tle1", "tle2", "wishToQuery", "lastRequested" FROM `Satellites`;--> statement-breakpoint
DROP TABLE `Satellites`;--> statement-breakpoint
ALTER TABLE `__new_Satellites` RENAME TO `Satellites`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `Satellites_noradId_unique` ON `Satellites` (`noradId`);