import { buildBeneficiaries, MAX_BENEFICIARY_WEIGHT, type Beneficiary } from './beneficiaries';

/**
 * How a post's author rewards are paid (issue #376):
 * - split: Hive's default, half HBD and half Hive Power
 * - power_up: all Hive Power
 * - burn: everything left after the other beneficiaries goes to @null,
 *   which destroys it
 */
export type PayoutOption = 'split' | 'power_up' | 'burn';

export const DEFAULT_PAYOUT: PayoutOption = 'split';
/** Hive's burn account: whatever it receives is destroyed. */
export const BURN_ACCOUNT = 'null';

export const PAYOUT_OPTIONS: readonly { value: PayoutOption; label: string; hint: string }[] = [
  { value: 'split', label: '50/50', hint: 'Half HBD, half Hive Power' },
  { value: 'power_up', label: 'Power up', hint: 'All rewards as Hive Power' },
  { value: 'burn', label: 'Burn', hint: 'Rewards go to @null and are destroyed' },
];

export function isPayoutOption(value: unknown): value is PayoutOption {
  return value === 'split' || value === 'power_up' || value === 'burn';
}

/** Hive's comment_options for a post. */
export interface CommentOptions {
  author: string;
  permlink: string;
  max_accepted_payout: string;
  percent_hbd: number;
  allow_votes: boolean;
  allow_curation_rewards: boolean;
  extensions: [0, { beneficiaries: Beneficiary[] }][];
}

/**
 * The comment_options to broadcast with a post: the payout choice plus the
 * beneficiaries (the author's picks and @snapie's share, and @null's when
 * burning). Null when Hive's defaults already match: 50/50 and no
 * beneficiaries. Throws if the beneficiaries break Hive's limits.
 */
export function commentOptionsFor({
  author,
  permlink,
  payout,
  beneficiaries: extra = [],
  snapieWeight,
}: {
  author: string;
  permlink: string;
  payout: PayoutOption;
  beneficiaries?: readonly Beneficiary[];
  snapieWeight: number;
}): CommentOptions | null {
  let beneficiaries = buildBeneficiaries(extra, snapieWeight);
  if (payout === 'burn') {
    // @snapie and the author's picks keep their shares; @null gets the
    // part that would have gone to the author.
    const left = MAX_BENEFICIARY_WEIGHT - beneficiaries.reduce((sum, b) => sum + b.weight, 0);
    if (left > 0) beneficiaries = buildBeneficiaries([...extra, { account: BURN_ACCOUNT, weight: left }], snapieWeight);
  }
  if (payout === 'split' && beneficiaries.length === 0) return null;

  return {
    author,
    permlink,
    max_accepted_payout: '1000000.000 HBD',
    percent_hbd: payout === 'power_up' ? 0 : 10000,
    allow_votes: true,
    allow_curation_rewards: true,
    extensions: beneficiaries.length > 0 ? [[0, { beneficiaries }]] : [],
  };
}
