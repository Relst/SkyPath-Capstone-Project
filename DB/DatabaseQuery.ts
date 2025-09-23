import {SatelliteCatalogue, SatelliteCatalogueType} from "@/DB/schema";
import {ExpoSQLiteDatabase} from "drizzle-orm/expo-sqlite";
import {and, asc, desc, eq, gte, inArray, lte, sql} from "drizzle-orm";

interface SearchFilters {
    apogeeRange?: [number, number];
    dataStatusCodes?: string[];
    inclinationRange?: [number, number];
    launchSites?: string;
    objectTypes?: string[];
    operationalStatuses: string[];
    orbitCenters?: string[];
    orbitTypes?: string[];
    owners?: string;
    perigeeRange?: [number, number];
    periodRange?: [number, number];
    rcsRange?: [number, number];
    launchDateRange?: [string, string];


}

const columnMap = {
    objectName: SatelliteCatalogue.objectName,
    objectId: SatelliteCatalogue.objectId,
    noradCatId: SatelliteCatalogue.noradCatId,
} as const;

export async function searchSatelliteCatalogue(
    db: ExpoSQLiteDatabase,
    query: {
        name?: string;
        objectId?: string;
        noradId?: string;
    },
    filters?: SearchFilters,
    limit = 500,
    sortField: keyof typeof columnMap = "objectName",
    sortAsc = true
): Promise<SatelliteCatalogueType[]> {
    const conditions: any[] = [];
    // Text search
    if (query.name?.trim()) {
        conditions.push(
            sql`LOWER(
            ${SatelliteCatalogue.objectName}
            )
            LIKE
            ${`%${query.name.toLowerCase().trim()}%`}`
        );
    }

    if (query.objectId?.trim()) {
        conditions.push(
            sql`LOWER(
            ${SatelliteCatalogue.objectId}
            )
            LIKE
            ${`%${query.objectId.toLowerCase().trim()}%`}`
        );
    }

    if (query.noradId?.trim()) {
        const sanitizedNoradId = query.noradId.replace(/\D/g, "");
        if (sanitizedNoradId) {
            conditions.push(sql`${SatelliteCatalogue.noradCatId}
            LIKE
            ${`%${sanitizedNoradId}%`}`);
        }
    }



    // Filters
    if (filters) {
        if (filters.owners?.trim()) {
        conditions.push(eq(SatelliteCatalogue.owner, filters.owners));
        }

        if (filters.launchSites?.trim()) {
            conditions.push(eq(SatelliteCatalogue.launchSite,filters.launchSites));
        }

        if (filters.operationalStatuses?.length){
            conditions.push(inArray(SatelliteCatalogue.opsStatusCode, filters.operationalStatuses));
        }


        if (filters.objectTypes?.length) {
            conditions.push(inArray(SatelliteCatalogue.objectType, filters.objectTypes));
        }

        if (filters.orbitCenters?.length) {
            conditions.push(inArray(SatelliteCatalogue.orbitCenter, filters.orbitCenters));
        }

        if (filters.orbitTypes?.length) {
            conditions.push(inArray(SatelliteCatalogue.orbitType, filters.orbitTypes));
        }

        if (filters.dataStatusCodes?.length) {
            conditions.push(inArray(SatelliteCatalogue.dataStatusCode, filters.dataStatusCodes));
        }

        // Numeric ranges
        if (filters.periodRange) {
            const [min, max] = filters.periodRange;
            if (min != null) conditions.push(gte(SatelliteCatalogue.period, min));
            if (max != null) conditions.push(lte(SatelliteCatalogue.period, max));
        }

        if (filters.inclinationRange) {
            const [min, max] = filters.inclinationRange;
            if (min != null) conditions.push(gte(SatelliteCatalogue.inclination, min));
            if (max != null) conditions.push(lte(SatelliteCatalogue.inclination, max));
        }

        if (filters.apogeeRange) {
            const [min, max] = filters.apogeeRange;
            if (min != null) conditions.push(gte(SatelliteCatalogue.apogee, min));
            if (max != null) conditions.push(lte(SatelliteCatalogue.apogee, max));
        }

        if (filters.perigeeRange) {
            const [min, max] = filters.perigeeRange;
            if (min != null) conditions.push(gte(SatelliteCatalogue.perigee, min));
            if (max != null) conditions.push(lte(SatelliteCatalogue.perigee, max));
        }

        if (filters.rcsRange) {
            const [min, max] = filters.rcsRange;
            if (min != null) conditions.push(gte(SatelliteCatalogue.rcs, min));
            if (max != null) conditions.push(lte(SatelliteCatalogue.rcs, max));
        }

        // Launch date range
        if (filters.launchDateRange) {
            const [start, end] = filters.launchDateRange;
            if (start) conditions.push(gte(SatelliteCatalogue.launchDate, start));
            if (end) conditions.push(lte(SatelliteCatalogue.launchDate, end));
        }
    }
    if (conditions.length === 0) return [];


    let orderColumn: any = columnMap[sortField];
    if (sortField === "noradCatId") {
        orderColumn = sql`CAST(
        ${SatelliteCatalogue.noradCatId}
        AS
        INTEGER
        )`;
    }

    try {
        const result = await db
            .select()
            .from(SatelliteCatalogue)
            .where(and(...conditions))
            .orderBy(sortAsc ? asc(orderColumn) : desc(orderColumn))
            .limit(Math.max(1, Math.min(limit, 10000)));
        return result;
    } catch (error) {
        console.error("Search query failed:", error);
        throw new Error("Search failed. Please try again with different criteria.");
    }
}