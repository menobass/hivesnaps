/** The hashtag screen's list: first page, older pages on scroll, errors and retries, and a tag change. */
jest.mock('../../services/hashtagSearchService', () => ({ fetchHashtagPage: jest.fn() }));

import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useHashtagSnaps } from '../useHashtagSnaps';
import { fetchHashtagPage, type HashtagPage } from '../../services/hashtagSearchService';

const page = jest.mocked(fetchHashtagPage);
const snap = (author: string): { author: string; permlink: string; body: string; created: string } => ({
  author,
  permlink: 'p',
  body: '',
  created: '',
});

let result: ReturnType<typeof useHashtagSnaps>;
function Probe({ tag }: { tag: string }): null {
  result = useHashtagSnaps(tag);
  return null;
}
let r: ReactTestRenderer | undefined;
const render = async (tag: string): Promise<void> => {
  await act(async () => {
    if (r) r.update(<Probe tag={tag} />);
    else r = create(<Probe tag={tag} />);
  });
};
const authors = (): string[] => result.snaps.map(s => s.author);

beforeEach(() => {
  page.mockReset();
});
afterEach(async () => {
  await act(async () => r?.unmount());
  r = undefined;
});

it('loads the first page, then older ones, skipping repeats, until the end', async () => {
  page.mockResolvedValueOnce({ snaps: [snap('a'), snap('b')], nextStartId: 20 });
  await render('photography');
  expect(page).toHaveBeenLastCalledWith('photography', undefined, expect.any(AbortSignal));
  expect(authors()).toEqual(['a', 'b']);
  expect(result.hasMore).toBe(true);

  page.mockResolvedValueOnce({ snaps: [snap('b'), snap('c')], nextStartId: 10 });
  await act(async () => result.loadMore());
  expect(page).toHaveBeenLastCalledWith('photography', 20, expect.any(AbortSignal));
  expect(authors()).toEqual(['a', 'b', 'c']);

  page.mockResolvedValueOnce({ snaps: [], nextStartId: null });
  await act(async () => result.loadMore());
  expect(result.hasMore).toBe(false);
  await act(async () => result.loadMore());
  expect(page).toHaveBeenCalledTimes(3);
});

it('shows an error, stops loading more by itself, and retries the page that failed', async () => {
  page.mockResolvedValueOnce({ snaps: [snap('a')], nextStartId: 20 });
  await render('nft');
  page.mockRejectedValueOnce(new Error('down'));
  await act(async () => result.loadMore());
  expect(result.error).toBe('Couldn’t load #nft snaps.');
  expect(authors()).toEqual(['a']);

  await act(async () => result.loadMore()); // scrolling again doesn't hammer it
  expect(page).toHaveBeenCalledTimes(2);

  page.mockResolvedValueOnce({ snaps: [snap('b')], nextStartId: null });
  await act(async () => result.retry());
  expect(page).toHaveBeenLastCalledWith('nft', 20, expect.any(AbortSignal));
  expect(result.error).toBeNull();
  expect(authors()).toEqual(['a', 'b']);
});

it('retries an older page that failed even when the list is still empty', async () => {
  page.mockResolvedValueOnce({ snaps: [], nextStartId: 20 }); // every snap on page 1 was deleted
  await render('nft');
  page.mockRejectedValueOnce(new Error('down'));
  await act(async () => result.loadMore());
  page.mockResolvedValueOnce({ snaps: [snap('b')], nextStartId: null });
  await act(async () => result.retry());
  expect(page).toHaveBeenLastCalledWith('nft', 20, expect.any(AbortSignal));
  expect(authors()).toEqual(['b']);
});

it("drops a slow answer for the previous tag", async () => {
  let finishOld: (v: HashtagPage) => void = () => {};
  page.mockReturnValueOnce(new Promise<HashtagPage>(res => { finishOld = res; }));
  await render('old');
  page.mockResolvedValueOnce({ snaps: [snap('new')], nextStartId: null });
  await render('new');
  await act(async () => finishOld({ snaps: [snap('stale')], nextStartId: 5 }));
  expect(authors()).toEqual(['new']);
  expect(result.hasMore).toBe(false);
});

it('marks a snap after voting on it', async () => {
  page.mockResolvedValueOnce({ snaps: [snap('a')], nextStartId: null });
  await render('art');
  await act(async () => result.updateSnap('a', 'p', { hasUpvoted: true, net_votes: 3 }));
  expect(result.snaps[0]).toMatchObject({ hasUpvoted: true, net_votes: 3 });
});
