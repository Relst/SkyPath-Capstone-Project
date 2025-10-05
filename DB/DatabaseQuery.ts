import {and, eq, like, or} from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import type { SQLiteTableWithColumns } from 'drizzle-orm/sqlite-core';
import type { SearchFilters } from '@/components/AdvancedSearchDropdown';

interface LazyLoadOptions {
  pageSize?: number;
  currentPage: number;
}

interface LazyLoadResult<T> {
  data: T[];
  hasMore: boolean;
  currentPage: number;
  totalLoaded: number;
}

interface BasicSearchQuery {
  searchText?: string;
}

/**
 * Generic lazy loading function for database queries with search and filter support
 *
 * @param db - Drizzle database instance
 * @param table - The SQLite table to query (e.g., SatelliteCatalogue, Satellites)
 * @param select - Object specifying which columns to select (e.g., { id: table.id, name: table.name })
 * @param options - Pagination options (pageSize, currentPage)
 * @param searchQuery - Basic text search across common fields
 * @param filters - Advanced search filters (optional)
 * @returns Promise with data, hasMore flag, current page, and total loaded count
 */
export async function lazyLoadFromDatabase<
  TTable extends SQLiteTableWithColumns<any>,
>(
  db: ExpoSQLiteDatabase,
  table: TTable,
  select: Record<string, any>,
  options: LazyLoadOptions,
  searchQuery?: BasicSearchQuery,
  filters?: SearchFilters
): Promise<LazyLoadResult<any>> {
  const { pageSize = 50, currentPage } = options;
  const offset = currentPage * pageSize;

  try {
    // Build WHERE conditions
    const conditions: any[] = [];

    // Basic text search across multiple fields
    // Note: This assumes the table has these columns. Adjust based on your actual table structure
    if (searchQuery?.searchText?.trim()) {
      const searchTerm = `%${searchQuery.searchText.trim()}%`;
      const searchConditions: any[] = [];

      // Only add search conditions for columns that exist in the table
      if ('noradCatId' in table) {
      searchConditions.push(like(table.noradCatId, searchTerm));
      } else if ('noradId' in table) {
          searchConditions.push(like(table.noradId, searchTerm));
      } //Jank method due to name typing mismatch between satellites and satelliteCatalogue
      if ('objectName' in table) searchConditions.push(like(table.objectName, searchTerm));
      if ('objectType' in table) searchConditions.push(like(table.objectType, searchTerm));
      if ('owner' in table) searchConditions.push(like(table.owner, searchTerm));

      if (searchConditions.length > 0) {
        conditions.push(or(...searchConditions));
      }
    }

    // Apply advanced filters if provided
    if (filters) {
      if (filters.owner?.trim() && 'owner' in table) {
        conditions.push(eq(table.owner, `${filters.owner.trim()}`));
      }

      if (filters.launchSite?.trim() && 'launchSite' in table) {
        conditions.push(like(table.launchSite, `%${filters.launchSite.trim()}%`));
      }

      if (filters.opsStatus?.trim() && 'opsStatusCode' in table) {
        conditions.push(like(table.opsStatusCode, `%${filters.opsStatus.trim()}%`));
      }

      if (filters.objectType?.trim() && 'objectType' in table) {
        conditions.push(like(table.objectType, `%${filters.objectType.trim()}%`));
      }

      if (filters.orbitCenter?.trim() && 'orbitCenter' in table) {
        conditions.push(like(table.orbitCenter, `%${filters.orbitCenter.trim()}%`));
      }

      if (filters.orbitType?.trim() && 'orbitType' in table) {
        conditions.push(like(table.orbitType, `%${filters.orbitType.trim()}%`));
      }

      if (filters.dataStatusCode?.trim() && 'dataStatusCode' in table) {
        conditions.push(like(table.dataStatusCode, `%${filters.dataStatusCode.trim()}%`));
      }
    }

    // Build the query with custom select
    let query = db
      .select(select)
      .from(table)
      .limit(pageSize + 1) // Fetch one extra to check if there's more
      .offset(offset);

    // Apply WHERE conditions if any exist
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    // Execute query
    const results = await query;
    console.log("results are:", results )

    // Check if there are more results
    const hasMore = results.length > pageSize;
    const data = hasMore ? results.slice(0, pageSize) : results;

    return {
      data,
      hasMore,
      currentPage,
      totalLoaded: offset + data.length,
    };
  } catch (error) {
    console.error('Error in lazyLoadFromDatabase:', error);
    throw new Error('Failed to load data from database');
  }
}