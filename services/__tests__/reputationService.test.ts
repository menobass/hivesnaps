const mockCall = jest.fn();
jest.mock('../HiveClient', () => ({ getClient: () => ({ call: mockCall }) }));

import { fetchReputation } from '../reputationService';

beforeEach(() => mockCall.mockReset());

it('reads the score from bridge.get_profile and rounds it', async () => {
  mockCall.mockResolvedValue({ name: 'meno', reputation: 79.91 });
  await expect(fetchReputation('meno')).resolves.toBe(80);
  expect(mockCall).toHaveBeenCalledWith('bridge', 'get_profile', { account: 'meno' });
});

it('shows the starting score when it can’t be loaded', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockCall.mockRejectedValueOnce(new Error('all nodes down'));
  await expect(fetchReputation('meno')).resolves.toBe(25);
  mockCall.mockResolvedValueOnce(null);
  await expect(fetchReputation('ghost')).resolves.toBe(25);
});
