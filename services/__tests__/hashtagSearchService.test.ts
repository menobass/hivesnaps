/** Hashtag search: PeakD's tag index for which snaps, Hive for the snaps themselves. */
const mockGetContent = jest.fn();
jest.mock('../HiveClient', () => ({
  getClient: () => ({ database: { call: (...args: unknown[]) => mockGetContent(...args) } }),
}));

import { fetchHashtagPage, normalizeHashtag } from '../hashtagSearchService';

const realFetch = global.fetch;
const index = (entries: unknown, ok = true): void => {
  global.fetch = jest.fn().mockResolvedValue({ ok, status: ok ? 200 : 503, json: async () => entries }) as unknown as typeof fetch;
};
const url = (): string => (global.fetch as jest.Mock).mock.calls[0][0];

beforeEach(() => {
  mockGetContent.mockReset();
  mockGetContent.mockImplementation(async (_method: string, [author, permlink]: string[]) => ({
    author,
    permlink,
    body: `#photography by ${author}`,
    created: '2026-12-13T10:00:00',
  }));
});
afterEach(() => {
  global.fetch = realFetch;
});

it('normalizes the tag the way the index stores it', () => {
  expect(normalizeHashtag('  #Photography ')).toBe('photography');
  expect(normalizeHashtag('##NFT')).toBe('nft');
});

it('asks PeakD for the lowercase tag and fetches each snap from Hive, in order', async () => {
  index([
    { id: 30, author: 'alice', permlink: 'a' },
    { id: 20, author: 'bob', permlink: 'b' },
  ]);
  const page = await fetchHashtagPage('#Photography');
  expect(url()).toBe('https://peakd.com/api/public/snaps/tags?container=peak.snaps&tag=photography');
  expect(mockGetContent).toHaveBeenCalledWith('get_content', ['alice', 'a']);
  expect(page.snaps.map(s => s.author)).toEqual(['alice', 'bob']);
  expect(page.nextStartId).toBe(20);
});

it('pages back from startId', async () => {
  index([{ id: 10, author: 'carol', permlink: 'c' }]);
  await fetchHashtagPage('photography', 20);
  expect(url()).toContain('&startId=20');
});

it("leaves out a snap Hive can't return, without failing the page", async () => {
  index([
    { id: 3, author: 'gone', permlink: 'x' },
    { id: 2, author: 'flaky', permlink: 'y' },
    { id: 1, author: 'fine', permlink: 'z' },
  ]);
  mockGetContent.mockImplementation(async (_m: string, [author, permlink]: string[]) => {
    if (author === 'gone') return { author: '', permlink: '' }; // deleted
    if (author === 'flaky') throw new Error('node down');
    return { author, permlink, body: '', created: '' };
  });
  const page = await fetchHashtagPage('photography');
  expect(page.snaps.map(s => s.author)).toEqual(['fine']);
  expect(page.nextStartId).toBe(1);
});

it('reports the end when the index has nothing more', async () => {
  index([]);
  expect(await fetchHashtagPage('photography', 1)).toEqual({ snaps: [], nextStartId: null });
});

it('throws when the index is down or answers nonsense', async () => {
  index([], false);
  await expect(fetchHashtagPage('photography')).rejects.toThrow('503');
  index({ error: 'nope' });
  await expect(fetchHashtagPage('photography')).rejects.toThrow('unexpected');
});
