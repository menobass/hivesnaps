import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchHashtagPage, type HashtagSnap } from '../services/hashtagSearchService';

interface HashtagSnaps {
  snaps: HashtagSnap[];
  /** The first page (or a refresh) is loading. */
  loading: boolean;
  /** An older page is loading. */
  loadingMore: boolean;
  /** Set when a page couldn't be loaded. */
  error: string | null;
  /** Whether there may be older snaps to load. */
  hasMore: boolean;
  refresh: () => void;
  /** Loads the next, older page; ignored while loading, after an error or at the end. */
  loadMore: () => void;
  /** Tries again whatever failed: the first page, or the next one. */
  retry: () => void;
  /** Applies changes to one snap, e.g. after voting on it. */
  updateSnap: (author: string, permlink: string, changes: Partial<HashtagSnap>) => void;
}

const key = (s: { author: string; permlink: string }): string => `${s.author}/${s.permlink}`;

/** Snaps tagged `hashtag`, newest first, a page at a time. */
export function useHashtagSnaps(hashtag: string | undefined): HashtagSnaps {
  const [snaps, setSnaps] = useState<HashtagSnap[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextStartId, setNextStartId] = useState<number | null>(null);
  // Each load gets a number; an answer for an older load (another tag, a
  // refresh since) is dropped.
  const requestRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  // The page whose load failed (undefined: the first), for retry.
  const failedStartIdRef = useRef<number | undefined>(undefined);

  const load = useCallback(
    async (startId?: number) => {
      if (!hashtag) return;
      const request = ++requestRef.current;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const first = startId === undefined;
      if (first) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const page = await fetchHashtagPage(hashtag, startId, controller.signal);
        if (request !== requestRef.current) return;
        setSnaps(prev => {
          if (first) return page.snaps;
          const seen = new Set(prev.map(key));
          return [...prev, ...page.snaps.filter(s => !seen.has(key(s)))];
        });
        setNextStartId(page.nextStartId);
      } catch (err) {
        if (request !== requestRef.current) return;
        if (__DEV__) console.warn('[useHashtagSnaps] Failed to load', hashtag, err);
        failedStartIdRef.current = startId;
        setError(`Couldn’t load #${hashtag} snaps.`);
        if (first) setSnaps([]);
      } finally {
        if (request === requestRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [hashtag]
  );

  useEffect(() => {
    setSnaps([]);
    setNextStartId(null);
    void load();
    return () => controllerRef.current?.abort();
  }, [load]);

  const refresh = useCallback(() => void load(), [load]);
  const loadMore = useCallback(() => {
    if (loading || loadingMore || error || nextStartId === null) return;
    void load(nextStartId);
  }, [loading, loadingMore, error, nextStartId, load]);

  const retry = useCallback(() => void load(failedStartIdRef.current), [load]);

  const updateSnap = useCallback((author: string, permlink: string, changes: Partial<HashtagSnap>) => {
    setSnaps(prev => prev.map(s => (s.author === author && s.permlink === permlink ? { ...s, ...changes } : s)));
  }, []);

  return { snaps, loading, loadingMore, error, hasMore: nextStartId !== null, refresh, loadMore, retry, updateSnap };
}
