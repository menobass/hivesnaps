import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Whether the app has gone to the background since `watching` turned true.
 * Resets each time `watching` turns false, e.g. when a player closes.
 */
export function useLeftApp(watching: boolean): boolean {
  const [left, setLeft] = useState(false);

  useEffect(() => {
    setLeft(false);
    if (!watching) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') setLeft(true);
    });
    return () => subscription.remove();
  }, [watching]);

  return left;
}
