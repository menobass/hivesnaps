jest.mock('../../services/appLock', () => ({ loadAppLock: jest.fn(), setAppLock: jest.fn() }));
jest.mock('../../services/LocalAuthService', () => ({
  AuthCancelledError: class extends Error {},
  localAuthService: { isAvailable: jest.fn().mockResolvedValue(true) },
}));
jest.mock('@expo/vector-icons', () => ({ FontAwesome: 'FontAwesome' }));
let mockFocus: () => void = () => {};
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => {
    mockFocus = effect;
    require('react').useEffect(effect, [effect]);
  },
}));

import React from 'react';
import { Switch } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AppLockSetting } from '../../app/components/profile/AppLockSetting';
import { loadAppLock } from '../../services/appLock';
import { createProfileScreenStyles } from '../../styles/ProfileScreenStyles';

const load = loadAppLock as jest.Mock;
let r: ReactTestRenderer;
const toggle = () => r.root.findByType(Switch).props;
const retry = () => r.root.findAll(n => n.props.accessibilityRole === 'button' && !!n.props.onPress)[0];
const mount = () =>
  act(async () => {
    r = create(
      <AppLockSetting
        colors={{ text: '#000', button: '#00f', border: '#ccc' }}
        styles={createProfileScreenStyles(false)}
      />
    );
  });

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(async () => {
  await act(async () => r.unmount());
  jest.restoreAllMocks();
});

it('shows a change made on another copy of the screen', async () => {
  load.mockResolvedValue(true);
  await mount();
  expect(toggle().value).toBe(true);
  load.mockResolvedValue(false);
  await act(async () => mockFocus());
  expect(toggle().value).toBe(false);
});

it('offers another try when the setting cannot be read', async () => {
  load.mockRejectedValueOnce(new Error('keychain'));
  await mount();
  expect(toggle().disabled).toBe(true);
  load.mockResolvedValue(true);
  await act(async () => retry().props.onPress());
  expect(toggle()).toMatchObject({ value: true, disabled: false });
  expect(retry()).toBeUndefined();
});
