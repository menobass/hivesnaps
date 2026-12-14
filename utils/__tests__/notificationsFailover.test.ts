/**
 * Notification reads go through the shared Hive client, so a node that
 * answers with an RPC error is skipped for the next one instead of showing
 * an empty list. The client is real; only dhive's network calls are faked.
 */
const mockCall = jest.fn();
// Like dhive, `call` is a method that reads its node from `this`.
jest.mock('@hiveio/dhive', (): { Client: unknown; PrivateKey: object } => ({
  Client: class {
    node: string;
    constructor(nodes: string[]) {
      this.node = nodes[0];
    }
    call(...args: unknown[]): unknown {
      return mockCall(this.node, ...args);
    }
  },
  PrivateKey: {},
}));
jest.mock('../hiveAuthErrors', (): { isAuthorityMismatchError: () => boolean; emitAuthorityMismatch: jest.Mock } => ({
  isAuthorityMismatchError: (): boolean => false,
  emitAuthorityMismatch: jest.fn(),
}));

import { fetchNotifications, fetchUnreadNotificationState } from '../notifications';
import { getCurrentNode } from '../../services/HiveClient';

const notification = { id: 7, type: 'vote', score: 50, date: '2026-12-14T00:00:00', msg: '@a voted', url: '@b/c' };

beforeAll((): void => {
  // No beacon: the client keeps its built-in node list.
  global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
  jest.spyOn(console, 'warn').mockImplementation((): void => {});
  jest.spyOn(console, 'log').mockImplementation((): void => {});
});
beforeEach((): void => {
  mockCall.mockReset();
});

it('asks the next node when one answers with an RPC error', async (): Promise<void> => {
  const failing = getCurrentNode();
  mockCall.mockImplementation(async (node: string): Promise<(typeof notification)[]> => {
    if (node === failing) throw new Error('RPCError: Internal Error');
    return [notification];
  });

  const got = await fetchNotifications('meno', 20, 99);
  expect(got).toEqual([notification]);
  expect(mockCall).toHaveBeenCalledWith(failing, 'bridge', 'account_notifications', {
    account: 'meno',
    limit: 20,
    last_id: 99,
  });
  const nodes = mockCall.mock.calls.map((c): unknown => c[0]);
  expect(nodes[1]).not.toBe(failing);
});

it('reads the unread state through bridge.unread_notifications', async (): Promise<void> => {
  mockCall.mockResolvedValue({ lastread: '2026-12-13T00:00:00', unread: 3 });
  await expect(fetchUnreadNotificationState('meno')).resolves.toEqual({ lastread: '2026-12-13T00:00:00', unread: 3 });
  expect(mockCall).toHaveBeenLastCalledWith(expect.any(String), 'bridge', 'unread_notifications', { account: 'meno' });
});

it('falls back to nothing new only when every node fails, with a warning', async (): Promise<void> => {
  mockCall.mockRejectedValue(new Error('down'));
  const error = jest.spyOn(console, 'error').mockImplementation((): void => {});
  const warn = console.warn as jest.Mock;
  warn.mockClear();
  await expect(fetchNotifications('meno')).resolves.toEqual([]);
  await expect(fetchUnreadNotificationState('meno')).resolves.toEqual({ lastread: '1970-01-01T00:00:00', unread: 0 });
  // Being offline for a moment is expected: a warning each, not a red error.
  expect(error).not.toHaveBeenCalled();
  expect(warn.mock.calls.filter((c): boolean => String(c[0]).startsWith('[notifications]'))).toHaveLength(2);
  error.mockRestore();
});
