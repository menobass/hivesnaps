import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { TextInput } from 'react-native';

/** Long enough for text set from code to reach the native field. */
const DELAY_MS = 100;

interface DeferredCursor {
  /** Puts the cursor at `cursor` once `text` has reached the field. */
  place: (cursor: number, text: string) => void;
  /** Pass every selection change on: a move by the person cancels a pending one. */
  onSelection: (start: number, end: number) => void;
}

/**
 * Moves the cursor after text is changed from code, unless the person moves
 * it first. Setting the text makes the field put the cursor at the end by
 * itself, so a move there (or to the intended spot) doesn't count as theirs.
 */
export function useDeferredCursor(input: RefObject<TextInput | null>): DeferredCursor {
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; cursor: number; end: number } | null>(null);

  const cancel = useCallback((): void => {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
  }, []);

  const place = useCallback(
    (cursor: number, text: string): void => {
      cancel();
      const timer = setTimeout(() => {
        pending.current = null;
        input.current?.setSelection(cursor, cursor);
      }, DELAY_MS);
      pending.current = { timer, cursor, end: text.length };
    },
    [cancel, input]
  );

  const onSelection = useCallback(
    (start: number, end: number): void => {
      const move = pending.current;
      if (!move || start !== end) {
        if (move) cancel(); // they selected text
        return;
      }
      if (start !== move.cursor && start !== move.end) cancel();
    },
    [cancel]
  );

  useEffect(() => cancel, [cancel]);

  return { place, onSelection };
}
