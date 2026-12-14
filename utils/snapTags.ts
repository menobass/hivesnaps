import { extractHashtags } from './hashtags';
import { SNAPIE_COMMUNITY } from '../constants/Hive';

/** Every snap from HiveSnaps carries these: the Snapie community, and "snaps". */
const BASE_TAGS = [SNAPIE_COMMUNITY, 'snaps'];
/** Hive front ends read at most about 10 tags; more are ignored or refused. */
const MAX_TAGS = 10;

/**
 * A new snap's metadata tags: the base tags, then the hashtags in its text.
 * Tag search (PeakD's index, other Hive front ends) reads these tags, not the
 * text, so without them a snap's hashtags can't be found.
 */
export function snapTags(body: string): string[] {
  const hashtags = extractHashtags(body).filter(tag => !BASE_TAGS.includes(tag));
  return [...BASE_TAGS, ...hashtags].slice(0, MAX_TAGS);
}

/**
 * An edited snap's tags: the tags it had, less those that came from the old
 * text's hashtags, plus the new text's hashtags. Other tags (the base tags,
 * ones another app added) stay.
 */
export function editedSnapTags(existingTags: unknown, oldBody: string, newBody: string): string[] {
  const existing = Array.isArray(existingTags)
    ? existingTags.filter((tag): tag is string => typeof tag === 'string')
    : [];
  const oldHashtags = new Set(extractHashtags(oldBody).filter(tag => !BASE_TAGS.includes(tag)));
  const kept = existing.filter(tag => !oldHashtags.has(tag.toLowerCase()));
  const added = extractHashtags(newBody).filter(tag => !kept.includes(tag));
  return [...kept, ...added].slice(0, MAX_TAGS);
}
