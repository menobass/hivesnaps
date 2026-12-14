/** "small" suits list rows and chips; "original" is the full picture. */
export type AvatarSize = 'original' | 'small';

/**
 * The path segment Ecency's image service needs for each size. It only
 * resizes for a pixel count: "small" or "medium" get the full 256 px picture.
 * 128 px stays sharp for avatars drawn up to about 43 pt on 3x screens.
 */
const SIZE_PATH: Record<AvatarSize, string> = {
  original: 'original',
  small: '128',
};

/**
 * The avatar URL for a Hive account (or community), from the one image host
 * the app uses. Build avatar URLs only through this, never by hand. For the
 * cached avatar when there is one, use `immediateAvatarUrl` from AvatarService.
 */
export const getAvatarImageUrl = (username: string | null | undefined, size: AvatarSize = 'original'): string => {
  const normalized = (username || '').trim().toLowerCase();
  if (!normalized) return '';
  return `https://images.ecency.com/u/${normalized}/avatar/${SIZE_PATH[size]}`;
};
