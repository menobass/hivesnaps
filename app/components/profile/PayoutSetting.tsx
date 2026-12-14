import React, { useCallback, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { loadPayoutOption, savePayoutOption } from '../../../services/payoutSetting';
import { PAYOUT_OPTIONS, type PayoutOption } from '../../../utils/payoutOptions';
import type { createProfileScreenStyles } from '../../../styles/ProfileScreenStyles';

interface PayoutSettingProps {
  colors: { text: string };
  styles: ReturnType<typeof createProfileScreenStyles>;
}

/** "Post rewards": how new snaps, replies and posts are paid (issue #376). */
export function PayoutSetting({ colors, styles }: PayoutSettingProps): React.ReactElement {
  const [option, setOption] = useState<PayoutOption | null>(null);

  // On every focus: it may have been changed on another copy of this screen.
  useFocusEffect(
    useCallback(() => {
      void loadPayoutOption().then(setOption);
    }, [])
  );

  const save = async (next: PayoutOption): Promise<void> => {
    try {
      await savePayoutOption(next);
      setOption(next);
    } catch (err) {
      console.warn('[PayoutSetting] Could not save the setting:', err);
      Alert.alert('Post rewards', 'Couldn’t save this setting. Please try again.');
    }
  };

  const choose = (next: PayoutOption): void => {
    if (next === option) return;
    if (next !== 'burn') {
      void save(next);
      return;
    }
    Alert.alert(
      'Burn your rewards?',
      'Your new snaps, replies and posts will send their author rewards to @null, which destroys them. You won’t earn from them. Shares for other beneficiaries are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Burn rewards', style: 'destructive', onPress: () => void save('burn') },
      ]
    );
  };

  const hint = PAYOUT_OPTIONS.find(o => o.value === option)?.hint ?? '';

  return (
    <View style={styles.payoutSection}>
      <View style={styles.appLockRow}>
        <View style={styles.payoutIcon}>
          <FontAwesome name="money" size={14} color={colors.text} />
        </View>
        <View style={styles.appLockText}>
          <Text style={styles.appLockTitle}>Post rewards</Text>
          <Text style={styles.appLockHint}>{hint ? `${hint}. ` : ''}Applies to new snaps, replies and posts</Text>
        </View>
      </View>
      <View style={styles.payoutOptions} accessibilityRole="radiogroup" accessibilityLabel="Post rewards">
        {PAYOUT_OPTIONS.map(o => {
          const selected = o.value === option;
          return (
            <TouchableOpacity
              key={o.value}
              style={[styles.payoutOption, selected && styles.payoutOptionSelected]}
              onPress={() => choose(o.value)}
              disabled={option === null}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: option === null }}
              accessibilityLabel={`${o.label}: ${o.hint}`}
            >
              <Text style={[styles.payoutOptionText, selected && styles.payoutOptionTextSelected]}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
