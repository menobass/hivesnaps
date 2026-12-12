import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, Platform } from 'react-native';
import { isAppLockOn, loadAppLock, unlockApp } from '../services/appLock';
import { AuthCancelledError, localAuthService } from '../services/LocalAuthService';

/** Time away after which the app locks again. */
export const RELOCK_AFTER_MS = 60_000;

interface AppLock {
  /** null until the setting has been read. */
  locked: boolean | null;
  /** Unlocked at least once since the app started. */
  opened: boolean;
  /** Hide the content: iOS is about to picture it for the app switcher. */
  covered: boolean;
  /** Why the last try failed, unless the person cancelled it. */
  error: string | null;
  unlock: () => Promise<void>;
}

export function useAppLock(): AppLock {
  const [locked, setLocked] = useState<boolean | null>(null);
  const [opened, setOpened] = useState(false);
  const [covered, setCovered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lockedRef = useRef<boolean | null>(null);
  const unlockingRef = useRef(false);
  const leftAtRef = useRef<number | null>(null);
  // Ask without a tap, the next time the app is in front.
  const askOnReturnRef = useRef(false);

  const open = useCallback(() => {
    lockedRef.current = false;
    // Android's passcode screen counts as leaving the app.
    leftAtRef.current = null;
    setLocked(false);
    setOpened(true);
  }, []);

  const unlock = useCallback(async (): Promise<void> => {
    if (unlockingRef.current) return;
    unlockingRef.current = true;
    setError(null);
    try {
      await unlockApp();
      open();
    } catch (err) {
      if (!(err instanceof AuthCancelledError)) {
        console.warn('[useAppLock] Could not unlock:', err);
        setError('Couldn’t unlock. Please try again.');
      }
    } finally {
      unlockingRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    const lock = (): void => {
      lockedRef.current = true;
      setLocked(true);
      Keyboard.dismiss();
      // A prompt opened while the app isn't in front is cancelled at once.
      if (AppState.currentState === 'active') void unlock();
      else askOnReturnRef.current = true;
    };

    let cancelled = false;
    loadAppLock()
      .catch(err => {
        console.warn('[useAppLock] Could not read the setting, locking:', err);
        return true;
      })
      .then(on => {
        if (cancelled) return;
        if (on) lock();
        else open();
      });

    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        // A prompt makes the app inactive without anyone leaving it.
        if (state === 'background' || !localAuthService.isPrompting) {
          // iOS reports 'background' seconds after the app stops being in
          // front, so count from whichever comes first.
          leftAtRef.current ??= Date.now();
          // Android's recent apps screen can't be covered from here, and
          // pickers and the camera count as leaving the app there.
          if (Platform.OS === 'ios' && isAppLockOn()) setCovered(true);
        }
        if (state === 'background') {
          // Don't ask again right after Android's passcode screen was cancelled.
          askOnReturnRef.current = !localAuthService.isPrompting;
        }
        return;
      }

      const leftAt = leftAtRef.current;
      leftAtRef.current = null;
      if (lockedRef.current) {
        if (askOnReturnRef.current) void unlock();
      } else if (lockedRef.current === false && leftAt !== null && isAppLockOn()) {
        const away = Date.now() - leftAt;
        // Negative: the phone's clock was set back.
        if (away < 0 || away >= RELOCK_AFTER_MS) lock();
      }
      askOnReturnRef.current = false;
      setCovered(false);
    });

    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [open, unlock]);

  return { locked, opened, covered, error, unlock };
}
