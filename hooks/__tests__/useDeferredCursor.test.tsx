import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useDeferredCursor } from '../useDeferredCursor';

const setSelection = jest.fn();
const input = { current: { setSelection } } as never;
let cursor: ReturnType<typeof useDeferredCursor>;
let r: ReactTestRenderer;
function Harness() {
  cursor = useDeferredCursor(input);
  return null;
}

beforeEach(async () => {
  jest.useFakeTimers();
  setSelection.mockClear();
  await act(async () => { r = create(<Harness />); });
});
afterEach(async () => {
  await act(async () => r.unmount());
  jest.useRealTimers();
});

// 'Hi' becomes 'Hi there' with the cursor after 'there' (8).
it('places the cursor once the text has arrived', () => {
  cursor.place(8, 'Hi there');
  // The field puts the cursor at the end by itself; that isn't the person.
  cursor.onSelection(8, 8);
  jest.advanceTimersByTime(100);
  expect(setSelection).toHaveBeenCalledWith(8, 8);
});

it('keeps placing a cursor mid-text after the field jumps to the end', () => {
  cursor.place(3, 'Hi there, bye');
  cursor.onSelection(13, 13);
  jest.advanceTimersByTime(100);
  expect(setSelection).toHaveBeenCalledWith(3, 3);
});

it.each([
  ['moves the cursor', 0, 0],
  ['selects text', 0, 2],
])('leaves it alone when the person %s first', (_name, start, end) => {
  cursor.place(8, 'Hi there');
  cursor.onSelection(start, end);
  jest.advanceTimersByTime(100);
  expect(setSelection).not.toHaveBeenCalled();
});

it('does nothing after the screen closes', async () => {
  cursor.place(8, 'Hi there');
  await act(async () => r.unmount());
  jest.advanceTimersByTime(100);
  expect(setSelection).not.toHaveBeenCalled();
  await act(async () => { r = create(<Harness />); });
});
