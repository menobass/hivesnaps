/** Hidden replies can be shown on request, and are hidden again on the next thread. */
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useHiddenReplies } from '../useHiddenReplies';

type R = { author: string; replies?: R[] };
const thread: R[] = [{ author: 'alice', replies: [{ author: 'spammer' }, { author: 'bob' }] }, { author: 'spammer' }];
const isHidden = (r: R): boolean => r.author === 'spammer';

let result: ReturnType<typeof useHiddenReplies>;
function Probe({ replies, threadKey }: { replies: R[] | null; threadKey: string }) {
  result = useHiddenReplies(replies, isHidden, threadKey);
  return null;
}

let r: ReactTestRenderer;
const render = (replies: R[] | null, threadKey: string) =>
  act(() => {
    if (r) r.update(<Probe replies={replies} threadKey={threadKey} />);
    else r = create(<Probe replies={replies} threadKey={threadKey} />);
  });

it('counts hidden replies and shows them on request until the thread changes', async () => {
  await render(null, 'a/1');
  expect(result.count).toBe(0);

  await render(thread, 'a/1');
  expect(result).toMatchObject({ count: 2, shown: false });
  await act(() => result.toggle());
  expect(result.shown).toBe(true);
  await act(() => result.toggle());
  expect(result.shown).toBe(false);

  await act(() => result.toggle());
  await render(thread, 'b/2');
  expect(result.shown).toBe(false);
  // Back on the first thread: hidden again until asked.
  await render(thread, 'a/1');
  expect(result.shown).toBe(false);
});

it('is never "shown" when nothing is hidden', async () => {
  await render([{ author: 'alice' }], 'c/3');
  await act(() => result.toggle());
  expect(result).toMatchObject({ count: 0, shown: false });
});
