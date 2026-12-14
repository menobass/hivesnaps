// Pulls comment-velocity-ranked "trending" snaps (and occasional resurrected
// "From the Vault" content, blended server-side) from snapie.io's discovery
// engine. Fetched once per feed session, not paginated — this is a fixed
// "what's hot right now" shelf, not a recurring stream.

// Type-only: avoids pulling useFeedData.ts's runtime (a React hook with
// module-load side effects) into this plain service module.
import type { Snap } from '../hooks/useFeedData';

const DISCOVERY_URL = 'https://snapie.io/api/discovery/snap-candidates';
// snapie.io sometimes needs ~10 s while it recomputes the list (then answers
// in well under a second), and nothing waits on this request, so be patient.
const FETCH_TIMEOUT_MS = 20_000;
/** After a failure, calls return nothing for this long before trying again. */
export const TRENDING_RETRY_MS = 60 * 1000;
const LIMIT = 10;

export type DiscoveryReason = 'trending' | 'resurrected';

export type TrendingSnap = Snap & {
  isDiscovery: true;
  discoveryReason: DiscoveryReason;
};

interface DiscoveryResponse {
  items: TrendingSnap[];
  hasMore: boolean;
}

let cooldownUntil = 0;
let lastFetchFailed = false;

/** Whether the last request failed (so an empty result means "couldn't load", not "nothing trending"). */
export function didLastTrendingFetchFail(): boolean {
  return lastFetchFailed;
}

export async function fetchTrendingSnaps(username?: string): Promise<TrendingSnap[]> {
  if (Date.now() < cooldownUntil) {
    return [];
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const params = new URLSearchParams({ limit: LIMIT.toString(), offset: '0' });
  if (username) params.set('username', username);

  try {
    const res = await fetch(`${DISCOVERY_URL}?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Discovery feed fetch failed: ${res.status} ${res.statusText}`);
    }
    const data: DiscoveryResponse = await res.json();
    lastFetchFailed = false;
    return data.items ?? [];
  } catch (error) {
    // Expected now and then (a slow or unreachable snapie.io); the feed works
    // without the trending snaps, so this is a warning, not an error.
    console.warn('[discoveryService] Couldn’t load trending snaps, will try again later:', error);
    lastFetchFailed = true;
    cooldownUntil = Date.now() + TRENDING_RETRY_MS;
    return [];
  } finally {
    clearTimeout(timer);
  }
}
