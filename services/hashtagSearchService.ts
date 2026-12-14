/**
 * Snaps with a hashtag, newest first, from PeakD's public tag index
 * (https://peakd.com/api/public/snaps/tags) instead of scanning the last few
 * days of snap threads. The index gives each snap's author and permlink; the
 * snap itself comes from Hive, as everywhere else in the app.
 */
import { getClient } from './HiveClient';
import type { PostPayoutFields } from '../utils/payout';
import type { ActiveVote } from './ModerationService';
import { SNAPS_CONTAINER } from '../constants/Hive';

const PEAKD_TAGS_URL = 'https://peakd.com/api/public/snaps/tags';
const TIMEOUT_MS = 10_000;

interface TagIndexEntry {
  id: number;
  author: string;
  permlink: string;
}

/** A snap as Hive's condenser API returns it (the fields the app uses). */
export interface HashtagSnap extends PostPayoutFields {
  author: string;
  permlink: string;
  body: string;
  created: string;
  category?: string;
  net_votes?: number;
  children?: number;
  active_votes?: ActiveVote[];
  json_metadata?: string;
  posting_json_metadata?: string;
  /** Set by the app once the viewer has voted on it. */
  hasUpvoted?: boolean;
}

export interface HashtagPage {
  snaps: HashtagSnap[];
  /** Pass back as `startId` for the next, older page; null when there's none. */
  nextStartId: number | null;
}

/** "#Photography " → "photography": the index only knows lowercase tags. */
export function normalizeHashtag(tag: string): string {
  return tag.trim().replace(/^#+/, '').toLowerCase();
}

async function fetchTagIndex(tag: string, startId: number | undefined, signal?: AbortSignal): Promise<TagIndexEntry[]> {
  const params = new URLSearchParams({ container: SNAPS_CONTAINER, tag });
  if (startId !== undefined) params.set('startId', String(startId));
  const controller = new AbortController();
  const abort = (): void => controller.abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, TIMEOUT_MS);
  try {
    const res = await fetch(`${PEAKD_TAGS_URL}?${params}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`PeakD tag search answered ${res.status}`);
    const body: unknown = await res.json();
    if (!Array.isArray(body)) throw new Error('PeakD tag search gave an unexpected answer');
    return body.filter(
      (e): e is TagIndexEntry =>
        typeof e?.id === 'number' && typeof e?.author === 'string' && typeof e?.permlink === 'string'
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

/**
 * One page of snaps tagged `tag` (about 15), starting after `startId`.
 * Throws when the index can't be reached; a single snap Hive can't return
 * (deleted, or a node hiccup) is left out rather than failing the page.
 */
export async function fetchHashtagPage(tag: string, startId?: number, signal?: AbortSignal): Promise<HashtagPage> {
  const entries = await fetchTagIndex(normalizeHashtag(tag), startId, signal);
  if (entries.length === 0) return { snaps: [], nextStartId: null };
  const client = getClient();
  const snaps = await Promise.all(
    entries.map(async ({ author, permlink }) => {
      try {
        const snap = (await client.database.call('get_content', [author, permlink])) as HashtagSnap | null;
        return snap?.author ? snap : null;
      } catch {
        return null;
      }
    })
  );
  return {
    snaps: snaps.filter((s): s is HashtagSnap => s !== null),
    nextStartId: entries[entries.length - 1].id,
  };
}
