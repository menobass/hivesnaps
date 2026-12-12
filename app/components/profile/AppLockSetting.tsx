import React, { useEffect, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { loadAppLock, setAppLock } from '../../../services/appLock';
import { AuthCancelledError, localAuthService } from '../../../services/LocalAuthService';
import type { createProfileScreenStyles } from '../../../styles/ProfileScreenStyles';

interface AppLockSettingProps {
  colors: { text: string; button: string; border: string };
  styles: ReturnType<typeof createProfileScreenStyles>;
}

/** The "App lock" switch. Changing it asks for Face ID, fingerprint or passcode. */
export function AppLockSetting({ colors, styles }: AppLockSettingProps): React.ReactElement {
  const [on, setOn] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAppLock()
      .then(saved => {
        if (!cancelled) setOn(saved);
      })
      .catch(err => console.warn('[AppLockSetting] Could not read the setting:', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const change = async (next: boolean): Promise<void> => {
    try {
      if (next && !(await localAuthService.isAvailable())) {
        Alert.alert('Set up a passcode first', 'App lock uses your phone’s passcode, fingerprint or face. Set one up in your phone’s settings, then try again.');
        return;
      }
      await setAppLock(next);
      setOn(next);
    } catch (err) {
      if (err instanceof AuthCancelledError) return;
      console.warn('[AppLockSetting] Could not change the setting:', err);
      Alert.alert('App lock', `Couldn’t turn app lock ${next ? 'on' : 'off'}. Please try again.`);
    }
  };

  return (
    <View style={styles.appLockRow}>
      <FontAwesome name="lock" size={18} color={colors.text} />
      <View style={styles.appLockText}>
        <Text style={styles.appLockTitle}>App lock</Text>
        <Text style={styles.appLockHint}>
          Ask for Face ID, fingerprint or your phone’s passcode when you open the app, or come back after a minute
        </Text>
      </View>
      <Switch
        value={on ?? false}
        disabled={on === null}
        onValueChange={next => void change(next)}
        accessibilityLabel="App lock"
        trackColor={{ true: colors.button, false: colors.border }}
      />
    </View>
  );
}
