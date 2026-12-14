/**
 * Replies follow the person's Post rewards setting (issue #376): they go
 * through the shared posting helper, which is real here; only storage and
 * the Hive client are faked.
 */
let mockPayout = 'split';
jest.mock('../../services/payoutSetting', (): object => ({
  loadPayoutOption: async (): Promise<string> => mockPayout,
}));
// useReply takes its client when the module loads, so the fake lives in the mock.
jest.mock('../../services/HiveClient', (): object => {
  const broadcast = { comment: jest.fn(), sendOperations: jest.fn() };
  return { getClient: (): object => ({ broadcast }), mockBroadcast: broadcast };
});
jest.mock('../../services/AccountStorageService', (): object => ({
  accountStorageService: { getCurrentPostingKey: jest.fn().mockResolvedValue('posting-wif') },
}));
jest.mock('@hiveio/dhive', (): object => ({ PrivateKey: { fromString: (): string => 'KEY' } }));
jest.mock('expo-image-picker', (): object => ({}));
jest.mock('../../utils/imageUploadService', (): object => ({ uploadImageSmart: jest.fn() }));
jest.mock('../../utils/imageConverter', (): object => ({ convertImageSmart: jest.fn() }));
jest.mock('../../services/pointsService', (): object => ({ awardPoints: jest.fn() }));
jest.mock('../../utils/pointsConfig', (): object => ({ isPointsEnabled: (): boolean => false }));

import React from 'react';
import { act, create } from 'react-test-renderer';
import { useReply } from '../useReply';

const { mockBroadcast } = jest.requireMock('../../services/HiveClient') as {
  mockBroadcast: { comment: jest.Mock; sendOperations: jest.Mock };
};

type Reply = ReturnType<typeof useReply>;

async function reply(video: string | null = null): Promise<void> {
  let latest!: Reply;
  const Test = (): null => {
    latest = useReply('meno');
    return null;
  };
  act(() => {
    create(React.createElement(Test));
  });
  await act(async (): Promise<void> => {
    await latest.submitReply({ target: { author: 'alice', permlink: 'snap-1' }, text: 'Nice!', video });
  });
}

beforeEach((): void => {
  jest.useFakeTimers(); // the reply polls for itself afterwards
  jest.clearAllMocks();
  mockBroadcast.comment.mockResolvedValue({ id: 'c' });
  mockBroadcast.sendOperations.mockResolvedValue({ id: 's' });
  mockPayout = 'split';
});
afterEach((): void => {
  jest.useRealTimers();
});

it('with 50/50, posts a plain reply, as before', async (): Promise<void> => {
  await reply();
  expect(mockBroadcast.sendOperations).not.toHaveBeenCalled();
  expect(mockBroadcast.comment).toHaveBeenCalledWith(
    expect.objectContaining({ parent_author: 'alice', parent_permlink: 'snap-1', author: 'meno', title: '' }),
    'KEY'
  );
});

it('with Burn, sends the reply’s rewards to @null and gives @snapie nothing, even with a video', async (): Promise<void> => {
  mockPayout = 'burn';
  await reply('https://play.3speak.tv/embed?v=meno/abc');
  const [ops] = mockBroadcast.sendOperations.mock.calls[0];
  expect(ops[0][0]).toBe('comment');
  expect(ops[0][1]).toMatchObject({ parent_author: 'alice', author: 'meno' });
  expect(ops[1][0]).toBe('comment_options');
  expect(ops[1][1].extensions).toEqual([[0, { beneficiaries: [{ account: 'null', weight: 10000 }] }]]);
});

it('with Power up, pays the reply all in Hive Power', async (): Promise<void> => {
  mockPayout = 'power_up';
  await reply();
  const [ops] = mockBroadcast.sendOperations.mock.calls[0];
  expect(ops[1][1]).toMatchObject({ percent_hbd: 0, extensions: [] });
});
