/**
 * Removes hidden comments from a reply tree. A hidden comment's replies are
 * kept, moved up into its place, so people's replies to (say) a game result
 * aren't hidden along with it.
 */
export function hideComments<T extends { replies?: T[] }>(comments: T[], isHidden: (c: T) => boolean): T[] {
  return comments.flatMap(comment => {
    const replies = comment.replies ? hideComments(comment.replies, isHidden) : undefined;
    if (isHidden(comment)) return replies ?? [];
    return [{ ...comment, replies }];
  });
}

/** How many comments in a reply tree `isHidden` would hide. */
export function countHidden<T extends { replies?: T[] }>(comments: T[], isHidden: (c: T) => boolean): number {
  return comments.reduce(
    (n, comment) => n + (isHidden(comment) ? 1 : 0) + (comment.replies ? countHidden(comment.replies, isHidden) : 0),
    0
  );
}

/** The reply tree with every comment kept, and the hidden ones marked `hidden: true`. */
export function markHidden<T extends { replies?: T[] }>(comments: T[], isHidden: (c: T) => boolean): T[] {
  return comments.map(comment => ({
    ...comment,
    ...(isHidden(comment) ? { hidden: true } : null),
    replies: comment.replies ? markHidden(comment.replies, isHidden) : comment.replies,
  }));
}

/** Whether `markHidden` marked this comment. */
export const isMarkedHidden = (comment: object): boolean => (comment as { hidden?: unknown }).hidden === true;
