import {drizzle} from "drizzle-orm/expo-sqlite";
import {useSQLiteContext, type SQLiteDatabase} from "expo-sqlite";
import * as schema from "@/DB/schema";
import {Paths} from "expo-file-system";
export const DATABASE_NAME = 'satelliteDatabaseV1.db';
import migrations from "@/drizzle/migrations";
import {useMigrations} from "drizzle-orm/expo-sqlite/migrator";
import {Platform} from "react-native";
import {createErrorReturn, createSuccessReturn} from "@/Errors/types";
import {remakeTables} from "@/app/(tabs)/settings";


/**
 * Hook to get a Drizzle ORM instance connected to SQLite
 * Throws error if not used within a SQLiteProvider
 */
export const useDrizzleDB = ()  => {
    const sqliteDB = useSQLiteContext()
    if (!sqliteDB) {
        throw new Error("SQLite database context is not available. Ensure that you are using this hook within a SQLiteProvider or inside a React Component.");
    }
    return drizzle(sqliteDB, {schema, logger : false})
}



export async function initSQLiteDatabase(db: SQLiteDatabase) {
  try {
    await db.execAsync("PRAGMA journal_mode = WAL;");
    console.log("Set journal_mode to WAL:");
    await db.execAsync("PRAGMA foreign_keys = ON;");
    console.log("Enforce Foreign Keys:");
    return createSuccessReturn(true, initSQLiteDatabase.name, "SQLiteDatabase");
  } catch (e) {
    return createErrorReturn({
      type: "setup-failure",
      message: "Failed to initialize SQLite database",
      context: { error: e instanceof Error ? e.message : String(e) },
    });
  }
}


let internalReset = false;
export function useDrizzleWithMigrations() {
    const db = useDrizzleDB();
    const { success, error } = useMigrations(db, migrations);
    if (error) {
        console.error("Failed to run migrations:", error);
        if (!internalReset) {
            remakeTables(db,
            ).then(s => console.log("Reset Once")); // deletes all tables and remakes with drizzle
            internalReset = true;
        }
    }
    return {success, error};
}

export type ExpoSQLiteDrizzleDB = ReturnType<typeof useDrizzleDB>;