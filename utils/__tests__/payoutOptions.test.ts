import { commentOptionsFor, isPayoutOption } from '../payoutOptions';

const post = { author: 'me', permlink: 'p' };
const beneficiariesOf = (o: ReturnType<typeof commentOptionsFor>): unknown => o?.extensions[0]?.[1].beneficiaries;

it('sends nothing extra for 50/50 with no beneficiaries', (): void => {
  expect(commentOptionsFor({ ...post, payout: 'split', snapieWeight: 0 })).toBeNull();
});

it('keeps 50/50 with beneficiaries, as before', (): void => {
  const o = commentOptionsFor({ ...post, payout: 'split', snapieWeight: 1000 });
  expect(o?.percent_hbd).toBe(10000);
  expect(o?.max_accepted_payout).toBe('1000000.000 HBD');
  expect(beneficiariesOf(o)).toEqual([{ account: 'snapie', weight: 1000 }]);
});

it('powers up everything', (): void => {
  const o = commentOptionsFor({ ...post, payout: 'power_up', snapieWeight: 0 });
  expect(o).toMatchObject({ author: 'me', permlink: 'p', percent_hbd: 0, extensions: [] });
  expect(commentOptionsFor({ ...post, payout: 'power_up', snapieWeight: 300 })?.percent_hbd).toBe(0);
});

it('burns the author’s whole share when there are no beneficiaries', (): void => {
  expect(beneficiariesOf(commentOptionsFor({ ...post, payout: 'burn', snapieWeight: 0 }))).toEqual([
    { account: 'null', weight: 10000 },
  ]);
});

it('burns only what’s left after the other beneficiaries, sorted by name', (): void => {
  const o = commentOptionsFor({
    ...post,
    payout: 'burn',
    snapieWeight: 1000,
    beneficiaries: [{ account: 'alice', weight: 500 }],
  });
  expect(beneficiariesOf(o)).toEqual([
    { account: 'alice', weight: 500 },
    { account: 'null', weight: 8500 },
    { account: 'snapie', weight: 1000 },
  ]);
});

it('adds no @null when the beneficiaries already take everything', (): void => {
  const o = commentOptionsFor({ ...post, payout: 'burn', snapieWeight: 300, beneficiaries: [{ account: 'bob', weight: 9700 }] });
  expect(beneficiariesOf(o)).toEqual([
    { account: 'bob', weight: 9700 },
    { account: 'snapie', weight: 300 },
  ]);
});

it('only accepts the three choices from storage', (): void => {
  expect(['split', 'power_up', 'burn'].every(isPayoutOption)).toBe(true);
  expect(isPayoutOption('decline')).toBe(false);
  expect(isPayoutOption(null)).toBe(false);
});
