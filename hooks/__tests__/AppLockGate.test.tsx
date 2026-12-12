jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1 },
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  supportedAuthenticationTypesAsync: jest.fn(),
  getEnrolledLevelAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));
jest.mock('react-native-screens', () => ({ FullWindowOverlay: 'FullWindowOverlay' }));

import React, { useEffect } from 'react';
import * as ReactNative from 'react-native';
import { AppState, Platform, Text, type AppStateStatus } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import * as LocalAuth from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const auth = LocalAuth.authenticateAsync as jest.Mock;
const level = LocalAuth.getEnrolledLevelAsync as jest.Mock;
const stored = SecureStore.getItemAsync as jest.Mock;
const CANCELLED = { success: false, error: 'user_cancel' };

const mounted = jest.fn();
const unmounted = jest.fn();
function Content() {
  useEffect(() => {
    mounted();
    return () => unmounted();
  }, []);
  return <Text>secret</Text>;
}

// The saved setting is cached for the life of the app, so each test gets its
// own copy of the modules (sharing React, React Native and the mocks above).
let AppLockGate: React.ComponentType<{ children: React.ReactNode }>;
let appLock: typeof import('../../services/appLock');
function freshModules(): void {
  jest.isolateModules(() => {
    jest.doMock('react', () => React);
    jest.doMock('react-native', () => ReactNative);
    jest.doMock('expo-local-authentication', () => LocalAuth);
    jest.doMock('expo-secure-store', () => SecureStore);
    appLock = require('../../services/appLock');
    AppLockGate = require('../../app/components/AppLockGate').AppLockGate;
  });
}

let emit: (state: AppStateStatus) => Promise<void>;
let now = 0;
let r: ReactTestRenderer;
const originalOS = Platform.OS;
const originalState = AppState.currentState;

const has = (text: string): boolean =>
  r.root.findAll(n => (n.type as unknown) === 'Text' && n.children.join('').includes(text)).length > 0;
const locked = (): boolean => has('HiveSnaps is locked');
const overlaid = (): boolean =>
  r.root.findAll(n => (n.type as unknown) === 'FullWindowOverlay' || n.props.statusBarTranslucent === true).length > 0;
const tapUnlock = (): Promise<void> =>
  act(async () => {
    r.root.findAll(n => n.props.accessibilityRole === 'button' && !!n.props.onPress)[0].props.onPress();
  });
const launch = (): Promise<void> =>
  act(async () => {
    r = create(
      <AppLockGate>
        <Content />
      </AppLockGate>
    );
  });
const goAway = async (ms: number): Promise<void> => {
  await emit('inactive');
  await emit('background');
  now += ms;
  await emit('active');
};

beforeEach(() => {
  jest.clearAllMocks();
  now = 1_000_000;
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  AppState.currentState = 'active';
  const listeners = new Set<(s: AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    const listener = fn as (s: AppStateStatus) => void;
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) } as never;
  });
  emit = state =>
    act(async () => {
      AppState.currentState = state;
      listeners.forEach(fn => fn(state));
    });
  level.mockReset().mockResolvedValue(1);
  auth.mockReset().mockResolvedValue({ success: true });
  stored.mockReset().mockResolvedValue('true');
  freshModules();
});
afterEach(async () => {
  await act(async () => r.unmount());
  Platform.OS = originalOS;
  AppState.currentState = originalState;
  jest.restoreAllMocks();
});

describe('opening the app', () => {
  it('opens straight away when app lock is off', async () => {
    stored.mockResolvedValue(null);
    await launch();
    expect(has('secret')).toBe(true);
    await goAway(600_000);
    expect(overlaid()).toBe(false);
    expect(auth).not.toHaveBeenCalled();
  });

  it('renders nothing of the app until unlocked', async () => {
    let finish!: (result: unknown) => void;
    auth.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    await launch();
    expect(auth).toHaveBeenCalledTimes(1);
    expect(locked()).toBe(true);
    expect(mounted).not.toHaveBeenCalled();
    await act(async () => finish({ success: true }));
    expect(has('secret')).toBe(true);
    expect(locked()).toBe(false);
  });

  it('stays locked after a cancel or a failure, and the button asks again', async () => {
    auth.mockResolvedValueOnce(CANCELLED);
    await launch();
    expect(locked()).toBe(true);
    expect(has('Couldn’t unlock')).toBe(false);
    auth.mockResolvedValueOnce({ success: false, error: 'lockout' });
    await tapUnlock();
    expect(has('Couldn’t unlock')).toBe(true);
    expect(mounted).not.toHaveBeenCalled();
    await tapUnlock();
    expect(has('secret')).toBe(true);
  });

  it('waits until the app is in front before asking', async () => {
    AppState.currentState = 'background';
    await launch();
    expect(auth).not.toHaveBeenCalled();
    expect(locked()).toBe(true);
    await emit('active');
    expect(auth).toHaveBeenCalledTimes(1);
    expect(has('secret')).toBe(true);
  });

  it('locks when the setting cannot be read', async () => {
    auth.mockResolvedValue(CANCELLED);
    stored.mockRejectedValue(new Error('keychain'));
    await launch();
    expect(locked()).toBe(true);
    expect(mounted).not.toHaveBeenCalled();
  });

  it('opens if the phone no longer has a passcode, but not if that cannot be checked', async () => {
    level.mockRejectedValueOnce(new Error('unavailable'));
    await launch();
    expect(locked()).toBe(true);
    level.mockResolvedValue(0);
    await tapUnlock();
    expect(has('secret')).toBe(true);
    expect(auth).not.toHaveBeenCalled();
  });
});

describe.each(['ios', 'android'] as const)('coming back on %s', os => {
  beforeEach(() => { Platform.OS = os; });

  it('stays open after less than a minute', async () => {
    await launch();
    await goAway(59_000);
    expect(overlaid()).toBe(false);
    expect(auth).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a minute', 60_000],
    ['the clock is set back', -5_000],
  ])('locks after %s, keeping the app as it was', async (_name, ms) => {
    await launch();
    auth.mockResolvedValue(CANCELLED);
    await goAway(ms);
    expect(locked()).toBe(true);
    expect(overlaid()).toBe(true);
    expect(auth).toHaveBeenCalledTimes(2);
    auth.mockResolvedValue({ success: true });
    await tapUnlock();
    expect(overlaid()).toBe(false);
    expect(mounted).toHaveBeenCalledTimes(1);
    expect(unmounted).not.toHaveBeenCalled();
  });

  it('asks again when coming back still locked', async () => {
    await launch();
    auth.mockResolvedValue(CANCELLED);
    await goAway(60_000);
    await goAway(1_000);
    expect(auth).toHaveBeenCalledTimes(3);
    expect(locked()).toBe(true);
  });
});

it('counts from when the app stops being in front, not from the later background event', async () => {
  await launch();
  auth.mockResolvedValue(CANCELLED);
  await emit('inactive');
  now += 10_000;
  await emit('background');
  now += 50_000;
  await emit('active');
  expect(locked()).toBe(true);
});

it('treats Android’s passcode screen as part of unlocking', async () => {
  Platform.OS = 'android';
  let finish!: (result: unknown) => void;
  auth.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  await launch();
  // Cancelled: doesn't ask again by itself.
  await emit('background');
  await act(async () => finish(CANCELLED));
  await emit('active');
  expect(auth).toHaveBeenCalledTimes(1);
  expect(locked()).toBe(true);
  // Slow but right: doesn't lock again at once.
  await tapUnlock();
  await emit('background');
  now += 120_000;
  await act(async () => finish({ success: true }));
  await emit('active');
  expect(locked()).toBe(false);
});

it('covers the app for the iOS app switcher, but not behind a prompt', async () => {
  Platform.OS = 'ios';
  await launch();
  await emit('inactive');
  expect(overlaid()).toBe(true);
  expect(locked()).toBe(false);
  await emit('active');
  expect(overlaid()).toBe(false);

  let finish!: (result: unknown) => void;
  auth.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const changing = appLock.setAppLock(false);
  await act(async () => {}); // let the prompt open
  expect(auth).toHaveBeenCalledTimes(2);
  await emit('inactive');
  expect(overlaid()).toBe(false);
  await act(async () => finish({ success: true }));
  await changing;
});

describe('changing the setting', () => {
  it('takes effect without a restart', async () => {
    stored.mockResolvedValue(null);
    await launch();
    await appLock.setAppLock(true);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('app_lock_enabled', 'true', expect.anything());
    auth.mockResolvedValue(CANCELLED);
    await goAway(60_000);
    expect(locked()).toBe(true);
  });

  it('is not saved when the person cancels', async () => {
    await launch();
    auth.mockResolvedValue(CANCELLED);
    await expect(appLock.setAppLock(false)).rejects.toThrow();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
    expect(appLock.isAppLockOn()).toBe(true);
  });
});
