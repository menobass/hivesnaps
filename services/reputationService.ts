import { getClient } from './HiveClient';

/** The score a brand-new account starts with, shown when none can be loaded. */
export const DEFAULT_REPUTATION = 25;

/**
 * An account's reputation score (the familiar 25-based number), from
 * `bridge.get_profile` through the shared client, so it gets the node list,
 * timeout and node switching. (`get_accounts`' raw `reputation` field reads 0
 * on current nodes, so it can't be used.) Falls back to 25 if it can't load.
 */
export async function fetchReputation(username: string): Promise<number> {
  try {
    const profile = await getClient().call('bridge', 'get_profile', { account: username });
    const score = Number(profile?.reputation);
    return Number.isFinite(score) ? Math.round(score) : DEFAULT_REPUTATION;
  } catch (error) {
    if (__DEV__) console.warn('[reputationService] Couldn’t load reputation for', username, error);
    return DEFAULT_REPUTATION;
  }
}
