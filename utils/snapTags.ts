import { extractHashtags } from './hashtags';

/** Every snap from HiveSnaps carries these: the Snapie community, and "snaps". */
const BASE_TAGS = ['hive-178315', 'snaps'];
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
