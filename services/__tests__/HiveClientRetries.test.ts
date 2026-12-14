/**
 * dhive retries a failed request forever unless the error has a `code`, and
 * React Native's "Network request failed" doesn't (issue #374). These tests
 * run dhive's real retry loop with only the network faked, and check that a
 * failed request stops instead of retrying in the background.
 */
const mockFetch = jest.fn();
jest.mock('cross-fetch', (): { __esModule: true; default: (...args: unknown[]) => unknown } => ({
  __esModule: true,
  default: (...args: unknown[]): unknown => mockFetch(...args),
}));
jest.mock('../../utils/hiveAuthErrors', (): { isAuthorityMismatchError: () => boolean; emitAuthorityMismatch: jest.Mock } => ({
  isAuthorityMismatchError: (): boolean => false,
  emitAuthorityMismatch: jest.fn(),
}));

import { createNodeClient, getClient } from '../HiveClient';

const offline = (): Promise<never> => Promise.reject(new TypeError('Network request failed'));
const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));
const rpcRequests = (): number => mockFetch.mock.calls.filter(c => !String(c[0]).includes('beacon')).length;

beforeAll((): void => {
  // The beacon is fetched with the global fetch: keep the built-in node list.
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;
  jest.spyOn(console, 'warn').mockImplementation((): void => {});
  jest.spyOn(console, 'log').mockImplementation((): void => {});
});
beforeEach((): void => {
  mockFetch.mockReset();
});

it('a request to an unreachable node stops after two tries', async (): Promise<void> => {
  mockFetch.mockImplementation(offline);
  const client = createNodeClient('https://node.example');

  await expect(client.call('bridge', 'unread_notifications', { account: 'meno' })).rejects.toThrow(
    'Hive node https://node.example failed 2 times in a row'
  );
  expect(mockFetch).toHaveBeenCalledTimes(2);

  await wait(1500); // dhive's old loop would have retried several times by now
  expect(mockFetch).toHaveBeenCalledTimes(2);
});

it('a quick blip is retried once and succeeds', async (): Promise<void> => {
  mockFetch.mockImplementationOnce(offline).mockImplementationOnce((_url: string, opts: { body: string }) =>
    Promise.resolve({
      ok: true,
      json: (): Promise<unknown> =>
        Promise.resolve({ jsonrpc: '2.0', id: JSON.parse(opts.body).id, result: { unread: 3 } }),
    })
  );
  await expect(createNodeClient('https://node.example').call('bridge', 'unread_notifications', {})).resolves.toEqual({
    unread: 3,
  });
  expect(mockFetch).toHaveBeenCalledTimes(2);
});

it('while offline, a read through the shared client tries each node twice, then stops', async (): Promise<void> => {
  mockFetch.mockImplementation(offline);
  await expect(getClient().call('bridge', 'unread_notifications', { account: 'meno' })).rejects.toThrow();
  const nodesTried = new Set(mockFetch.mock.calls.map((c): string => String(c[0]))).size;
  expect(nodesTried).toBeGreaterThan(1);
  expect(rpcRequests()).toBe(nodesTried * 2);

  await wait(1500);
  expect(rpcRequests()).toBe(nodesTried * 2); // nothing left retrying in the background
}, 15000);
