/**
 * App lock: whether opening the app asks for Face ID, fingerprint or the
 * phone's passcode. One setting for the whole app, not per account.
 */
import * as SecureStore from 'expo-secure-store';
import { localAuthService } from './LocalAuthService';

const STORAGE_KEY = 'app_lock_enabled';
// Kept next to the account keys: on iOS both survive deleting and
// reinstalling the app, so a reinstall doesn't open signed-in accounts.
const storeOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

let enabled: boolean | null = null;

/** The setting, read from storage the first time. Throws if it can't be read. */
export async function loadAppLock(): Promise<boolean> {
  if (enabled === null) enabled = (await SecureStore.getItemAsync(STORAGE_KEY, storeOptions)) === 'true';
  return enabled;
}

/** The setting as last loaded. On if it couldn't be read. */
export function isAppLockOn(): boolean {
  return enabled ?? true;
}

/** Turns the lock on or off, after checking it's the phone's owner. Throws if they cancel. */
export async function setAppLock(on: boolean): Promise<void> {
  if (await localAuthService.isAvailable()) {
    await localAuthService.authenticate(on ? 'Turn on app lock' : 'Turn off app lock');
  }
  if (on) await SecureStore.setItemAsync(STORAGE_KEY, 'true', storeOptions);
  else await SecureStore.deleteItemAsync(STORAGE_KEY, storeOptions);
  enabled = on;
}

/**
 * Asks for Face ID, fingerprint or passcode. Throws if it isn't given.
 *
 * Passes if the phone has no passcode any more: there's nothing to ask for,
 * and removing it already took the passcode.
 */
export async function unlockApp(): Promise<void> {
  if (await localAuthService.isAvailable()) await localAuthService.authenticate('Unlock HiveSnaps');
}
