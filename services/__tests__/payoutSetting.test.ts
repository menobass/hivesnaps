const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', (): object => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string): Promise<string | null> => mockStore.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string): Promise<void> => void mockStore.set(k, v)),
  },
}));

beforeEach((): void => {
  jest.resetModules();
  mockStore.clear();
});

const load = (): typeof import('../payoutSetting') => require('../payoutSetting');

it('is 50/50 until a choice is saved', async (): Promise<void> => {
  await expect(load().loadPayoutOption()).resolves.toBe('split');
});

it('keeps the saved choice after the app restarts', async (): Promise<void> => {
  await load().savePayoutOption('burn');
  jest.resetModules(); // a fresh start: nothing cached
  await expect(load().loadPayoutOption()).resolves.toBe('burn');
});

it('ignores an unknown stored value', async (): Promise<void> => {
  mockStore.set('hivesnaps_payout_option', 'decline');
  await expect(load().loadPayoutOption()).resolves.toBe('split');
});
