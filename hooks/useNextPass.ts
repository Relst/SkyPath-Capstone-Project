import { ExpoSQLiteDrizzleDB } from "@/DB/Drizzle-Provider";
import { computeNextPass } from "@/services/satellitePassService";
import { useEffect, useRef, useState } from "react";

interface NextPass {
  id: number;
  satelliteName: string;
  aos0: string;
  los0: string;
  aos: string;
  los: string;
  tle1: string;
  tle2: string;
}

interface PassCache {
  pass: NextPass;
  timeoutId: ReturnType< typeof setTimeout> | null;
}

interface UseNextPassesParams {
  satellites: { name: string; noradId: number }[];
  db: ExpoSQLiteDrizzleDB;
}

export function useNextPasses({ satellites, db }: UseNextPassesParams) {
  const [nextPasses, setNextPasses] = useState<NextPass[]>([]);
  const [loadingPasses, setLoadingPasses] = useState<Set<number>>(new Set());
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Cache to store passes and their timeouts
  const passCache = useRef<Map<number, PassCache>>(new Map());

  // Track which satellites we're currently processing
  const processingRef = useRef<Set<number>>(new Set());

  // Compute or update a single satellite's pass
  const computePassForSatellite = async (
    sat: { name: string; noradId: number },
    isUpdate = false
  ) => {
    const { noradId, name } = sat;

    // Prevent duplicate computations
    if (processingRef.current.has(noradId)) {
      console.log(`Already computing pass for ${name}, skipping...`);
      return;
    }

    processingRef.current.add(noradId);

    if (!isUpdate) {
      setLoadingPasses(prev => new Set(prev).add(noradId));
    }

    try {
      console.log(`Computing pass for ${name} (${noradId})...`);
      const result = await computeNextPass(db, noradId);

      if (result) {
        const newPass: NextPass = {
          id: noradId,
          satelliteName: name,
          aos0: result.pass.aos0,
          los0: result.pass.los0,
          aos : result.pass.aos,
          los : result.pass.los,
          tle1: result.tle1,
          tle2: result.tle2,
        };


        // Clear any existing timeout for this satellite
        const existingCache = passCache.current.get(noradId);
        if (existingCache?.timeoutId) {
          clearTimeout(existingCache.timeoutId);
        }

        // Calculate time until LOS to schedule recomputation
        const losTime = new Date(newPass.los0).getTime();
        const now = Date.now();
        const timeUntilLos = losTime - now;

        let timeoutId: ReturnType< typeof setTimeout> | null = null;

        // Only set timeout if LOS is in the future
        if (timeUntilLos > 0) {
          console.log(
            `Pass for ${name} ends in ${Math.round(timeUntilLos / 1000 / 60)} minutes ${Math.round(timeUntilLos/1000) % 60} seconds. Scheduling recomputation.`
          );

          timeoutId = setTimeout(() => {
            console.log(`Pass ended for ${name}, recomputing...`);
            computePassForSatellite(sat, true);
          }, timeUntilLos + 1000); // Add 1 second buffer
        } else {
          console.log(`Pass for ${name} already ended, will recompute on next cycle`);
          // If pass already ended, schedule immediate recomputation
          setTimeout(() => computePassForSatellite(sat, true), 0);
        }

        // Update cache
        passCache.current.set(noradId, {
          pass: newPass,
          timeoutId,
        });

        // Update state
        setNextPasses(prev => {
          const filtered = prev.filter(p => p.id !== noradId);
          return [...filtered, newPass].sort((a, b) =>
            new Date(a.aos0).getTime() - new Date(b.aos0).getTime()
          );
        });

        console.log(`✓ Pass computed for ${name}`);
      } else {
        console.log(`No pass found for ${name}`);
        // Remove from cache and state if no pass found
        const existingCache = passCache.current.get(noradId);
        if (existingCache?.timeoutId) {
          clearTimeout(existingCache.timeoutId);
        }
        passCache.current.delete(noradId);

        setNextPasses(prev => prev.filter(p => p.id !== noradId));
      }
    } catch (error) {
      console.error(`Error computing pass for ${name}:`, error);
    } finally {
      processingRef.current.delete(noradId);
      setLoadingPasses(prev => {
        const newSet = new Set(prev);
        newSet.delete(noradId);
        return newSet;
      });
    }
  };

  // Main effect: handle satellite list changes
  useEffect(() => {
    const currentNoradIds = new Set(satellites.map(s => s.noradId));
    const cachedNoradIds = new Set(passCache.current.keys());

    // Find removed satellites
    const removedIds = Array.from(cachedNoradIds).filter(
      id => !currentNoradIds.has(id)
    );

    // Find new satellites
    const newSatellites = satellites.filter(
      sat => !cachedNoradIds.has(sat.noradId)
    );

    // Clean up removed satellites
    removedIds.forEach(id => {
      console.log(`Removing satellite ${id} from cache`);
      const cache = passCache.current.get(id);
      if (cache?.timeoutId) {
        clearTimeout(cache.timeoutId);
      }
      passCache.current.delete(id);
      setNextPasses(prev => prev.filter(p => p.id !== id));
    });

    // Compute passes for new satellites
    if (newSatellites.length > 0) {
      console.log(`Computing passes for ${newSatellites.length} new satellites`);


      newSatellites.forEach((sat, index) => {
        setTimeout(() => {
          computePassForSatellite(sat, false);
        }, index * 100); // Stagger by 100ms
      });
    }

    // Mark initial load as complete after first computation cycle
    if (isInitialLoad && satellites.length > 0) {
      setTimeout(() => setIsInitialLoad(false), 1000);
    }

    // Cleanup function
    return () => {
      // Don't clear timeouts on unmount, only on satellite changes
    };
  }, [satellites, db]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Clear all timeouts when component unmounts
      passCache.current.forEach(cache => {
        if (cache.timeoutId) {
          clearTimeout(cache.timeoutId);
        }
      });
      passCache.current.clear();
    };
  }, []);

  const isLoading = isInitialLoad && loadingPasses.size > 0;
  const hasAnyPasses = nextPasses.length > 0;

  return {
    nextPasses,
    isLoading,
    hasAnyPasses,
    loadingCount: loadingPasses.size,
    totalCount: satellites.length,
  };
}