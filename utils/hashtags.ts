/**
 * A #hashtag that isn't part of a URL (not preceded by / or a letter), with
 * hyphens allowed inside: #react-native, #covid-19. Group 2 is the tag.
 * Global: use it through `new RegExp(HASHTAG_PATTERN)` so `lastIndex` isn't shared.
 */
export const HASHTAG_PATTERN = /(^|[^\/\w])#([a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)/g;

/**
 * The hashtags in a text, lowercase, each once, in order of appearance.
 * Only tags that start with a letter count: "#1 fan" isn't a tag, nor is a # in a link.
 */
export const extractHashtags = (text: string): string[] => {
  // A # inside a link ("?q=#photography") is part of the link, not a tag.
  const withoutLinks = text.replace(/(?:https?:\/\/|www\.)\S+/gi, ' ');
  const tags = Array.from(withoutLinks.matchAll(new RegExp(HASHTAG_PATTERN)), m => m[2].toLowerCase());
  return Array.from(new Set(tags.filter(tag => /^[a-z]/.test(tag))));
};
