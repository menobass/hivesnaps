/** A recording survives a failed upload, stops at 5 minutes, and isn't offered when the day is used up. */
const mockRecording = {
  prepareToRecordAsync: jest.fn(),
  startAsync: jest.fn(),
  stopAndUnloadAsync: jest.fn().mockResolvedValue(undefined),
  getURI: () => 'file:///rec.m4a',
};
jest.mock('expo-av', () => ({
  Audio: {
    Recording: jest.fn(() => mockRecording),
    RecordingOptionsPresets: {},
    requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
    setAudioModeAsync: jest.fn(),
  },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@expo/vector-icons', () => ({ FontAwesome: () => null }));
jest.mock('../../services/uploadLimits', () => ({ checkUploadLimit: jest.fn() }));

import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import AudioRecorderModal from '../../app/components/AudioRecorderModal';
import AudioButton from '../../app/components/AudioButton';
import { checkUploadLimit } from '../../services/uploadLimits';

const onClose = jest.fn();
const onAudioRecorded = jest.fn();
const realFetch = global.fetch;
let r: ReactTestRenderer;

const button = (text: string) => r.root.findAllByType(AudioButton).find(b => b.props.text === text);
const press = (text: string) => act(async () => { await button(text)!.props.onPress(); });
const seconds = (n: number) => act(async () => { await jest.advanceTimersByTimeAsync(n * 1000); });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  (checkUploadLimit as jest.Mock).mockResolvedValue(null);
  global.fetch = jest.fn().mockResolvedValue({ blob: async () => ({ size: 10 }) }) as unknown as typeof fetch;
});
afterEach(async () => {
  await act(async () => r.unmount());
  jest.useRealTimers();
  global.fetch = realFetch;
});

const open = () => act(async () => {
  r = create(<AudioRecorderModal isVisible username="free" onClose={onClose} onAudioRecorded={onAudioRecorded} />);
});

it('keeps the recording when the upload fails, and closes when it succeeds', async () => {
  await open();
  await press('Start Recording');
  await seconds(3);
  await press('Stop Recording');

  onAudioRecorded.mockResolvedValueOnce(false);
  await press('Use Audio');
  expect(onClose).not.toHaveBeenCalled();
  expect(button('Play')).toBeTruthy();

  onAudioRecorded.mockResolvedValueOnce(true);
  await press('Use Audio');
  expect(onAudioRecorded).toHaveBeenLastCalledWith({ size: 10 }, 3);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('stops by itself at 5 minutes', async () => {
  await open();
  await press('Start Recording');
  await seconds(299);
  expect(mockRecording.stopAndUnloadAsync).not.toHaveBeenCalled();
  await seconds(5);
  expect(mockRecording.stopAndUnloadAsync).toHaveBeenCalledTimes(1);
  await press('Use Audio');
  expect(onAudioRecorded).toHaveBeenCalledWith({ size: 10 }, 300);
});

it('shows the limit instead of the record button when the day is used up', async () => {
  (checkUploadLimit as jest.Mock).mockResolvedValue('No more today.');
  await open();
  expect(checkUploadLimit).toHaveBeenCalledWith('free', 'audio');
  expect(button('Start Recording')).toBeUndefined();
  expect(JSON.stringify(r.toJSON())).toContain('No more today.');
});

it('waits for the limit check before offering to record', async () => {
  let answer = (_: string | null) => {};
  (checkUploadLimit as jest.Mock).mockReturnValue(new Promise(res => { answer = res; }));
  await open();
  expect(button('Start Recording')).toBeUndefined();
  expect(button('Checking today’s limit…')?.props.disabled).toBe(true);
  await act(async () => answer(null));
  expect(button('Checking today’s limit…')).toBeUndefined();
  expect(button('Start Recording')).toBeTruthy();
});

it('offers to record if the limit check fails', async () => {
  (checkUploadLimit as jest.Mock).mockRejectedValue(new Error('offline'));
  await open();
  expect(button('Start Recording')).toBeTruthy();
});

it('leaves no recording behind when closed while the 5-minute stop is finishing', async () => {
  let readFile = (_: unknown) => {};
  await open();
  await press('Start Recording');
  global.fetch = jest.fn(() => new Promise(res => { readFile = res; })) as unknown as typeof fetch;
  await seconds(300);
  expect(mockRecording.stopAndUnloadAsync).toHaveBeenCalledTimes(1);

  const close = r.root.findAll(n => typeof n.props.onPress === 'function' && n.props.style && !n.props.text)[0];
  let closed = false;
  const closing = act(async () => { await close.props.onPress(); closed = true; });
  await act(async () => { await jest.advanceTimersByTimeAsync(0); });
  expect(onClose).not.toHaveBeenCalled();
  await act(async () => readFile({ blob: async () => ({ size: 10 }) }));
  await closing;
  expect(closed).toBe(true);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(mockRecording.stopAndUnloadAsync).toHaveBeenCalledTimes(1);
  expect(button('Play')).toBeUndefined();
  expect(button('Start Recording')).toBeTruthy();
});
