/**
 * The person's choice of how their posts' rewards are paid (issue #376).
 * One setting for the phone, kept in storage so it survives restarts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PAYOUT, isPayoutOption, type PayoutOption } from '../utils/payoutOptions';

const STORAGE_KEY = 'hivesnaps_payout_option';

let current: PayoutOption | null = null;

/** The setting, read from storage the first time. 50/50 if it can't be read. */
export async function loadPayoutOption(): Promise<PayoutOption> {
  if (current !== null) return current;
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    current = isPayoutOption(stored) ? stored : DEFAULT_PAYOUT;
  } catch (err) {
    console.warn('[payoutSetting] Couldn’t read the payout setting:', err);
    return DEFAULT_PAYOUT;
  }
  return current;
}

/** Saves the setting. Throws if it can't be saved. */
export async function savePayoutOption(option: PayoutOption): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, option);
  current = option;
}
