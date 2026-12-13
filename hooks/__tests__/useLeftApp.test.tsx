/** The 3Speak player stays paused after the app has been left, until it's reopened. */
import React from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useLeftApp } from '../useLeftApp';

let emit: (state: AppStateStatus) => void = () => {};
const remove = jest.fn();
jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
  emit = handler as (state: AppStateStatus) => void;
  return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
});

let result = false;
function Probe({ watching }: { watching: boolean }) {
  result = useLeftApp(watching);
  return null;
}

let r: ReactTestRenderer;
const render = (watching: boolean) =>
  act(() => {
    if (r) r.update(<Probe watching={watching} />);
    else r = create(<Probe watching={watching} />);
  });

it('turns true when the app goes to the background, and resets when the player closes', async () => {
  await render(true);
  expect(result).toBe(false);

  // Control Center or a notification only makes the app inactive.
  await act(() => emit('inactive'));
  await act(() => emit('active'));
  expect(result).toBe(false);

  await act(() => emit('background'));
  await act(() => emit('active'));
  expect(result).toBe(true);

  await render(false);
  expect(result).toBe(false);
  expect(remove).toHaveBeenCalled();
  await render(true);
  expect(result).toBe(false);
});
