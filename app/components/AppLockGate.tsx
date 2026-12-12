import React, { useMemo } from 'react';
import { BackHandler, Image, Modal, Platform, Pressable, Text, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { useColorScheme } from '../../components/useColorScheme';
import { useAppLock } from '../../hooks/useAppLock';
import { createAppLockStyles } from '../../styles/AppLockStyles';

/**
 * Keeps the app behind Face ID, fingerprint or passcode when app lock is on.
 *
 * On opening, the app isn't rendered at all until it's unlocked. When it
 * locks again later, it stays rendered underneath so nothing is lost.
 */
export function AppLockGate({ children }: { children: React.ReactNode }): React.ReactElement {
  const { locked, opened, covered, error, unlock } = useAppLock();
  const isDark = useColorScheme() === 'dark';
  const styles = useMemo(() => createAppLockStyles(isDark), [isDark]);

  const screen = (
    <View style={styles.screen}>
      {locked !== null && (
        <Image
          source={require('../../assets/images/appicon.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />
      )}
      {locked && (
        <>
          <Text style={styles.title} accessibilityRole="header">
            HiveSnaps is locked
          </Text>
          {error && (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          <Pressable style={styles.button} onPress={() => void unlock()} accessibilityRole="button">
            <Text style={styles.buttonText}>Unlock</Text>
          </Pressable>
        </>
      )}
    </View>
  );

  if (!opened) return screen;

  return (
    <>
      {children}
      {(locked || covered) && <OverEverything>{screen}</OverEverything>}
    </>
  );
}

/**
 * Covers the app including any open Modal. iOS won't present a second Modal
 * from the same place; on Android the last one opened is on top.
 */
function OverEverything({ children }: { children: React.ReactNode }): React.ReactElement {
  if (Platform.OS === 'ios') return <FullWindowOverlay>{children}</FullWindowOverlay>;
  return (
    <Modal
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => BackHandler.exitApp()}
    >
      {children}
    </Modal>
  );
}
