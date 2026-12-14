import { useCallback, useEffect, useMemo, useState } from 'react';
import { countHidden } from '../utils/hideComments';

interface HiddenReplies {
  /** Replies hidden by a mute or a content filter. */
  count: number;
  /** Whether they're being shown anyway. */
  shown: boolean;
  toggle: () => void;
}

/**
 * Lets someone show the replies a thread hides (muted accounts, content
 * filters) for a moment. Hidden again on the next thread: `threadKey`.
 */
export function useHiddenReplies<T extends { replies?: T[] }>(
  replies: T[] | null | undefined,
  isHidden: (reply: T) => boolean,
  threadKey: string
): HiddenReplies {
  const [shownFor, setShownFor] = useState<string | null>(null);
  // Forget the choice on another thread, so coming back starts hidden again.
  // (`shownFor === threadKey` below covers the render before this runs.)
  useEffect(() => setShownFor(null), [threadKey]);
  const count = useMemo(() => (replies ? countHidden(replies, isHidden) : 0), [replies, isHidden]);
  const shown = count > 0 && shownFor === threadKey;
  const toggle = useCallback(() => setShownFor(key => (key === threadKey ? null : threadKey)), [threadKey]);
  return { count, shown, toggle };
}
