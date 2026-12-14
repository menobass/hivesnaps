/** "small" suits list rows and chips; "original" is the full picture. */
export type AvatarSize = 'original' | 'small';

/**
 * The avatar URL for a Hive account (or community), from the one image host
 * the app uses. Build avatar URLs only through this, never by hand. For the
 * cached avatar when there is one, use `immediateAvatarUrl` from AvatarService.
 */
export const getAvatarImageUrl = (username: string | null | undefined, size: AvatarSize = 'original'): string => {
  const normalized = (username || '').trim().toLowerCase();
  if (!normalized) return '';
  return `https://images.ecency.com/u/${normalized}/avatar/${size}`;
};
