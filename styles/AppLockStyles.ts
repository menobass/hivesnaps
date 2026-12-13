import { StyleSheet } from 'react-native';
import { getTheme } from '../constants/Colors';

export const createAppLockStyles = (isDark: boolean) => {
  const theme = getTheme(isDark ? 'dark' : 'light');

  return StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: 32,
      backgroundColor: theme.background,
    },
    logo: { width: 96, height: 96, borderRadius: 22 },
    title: { fontSize: 20, fontWeight: '600', color: theme.text },
    error: { fontSize: 15, textAlign: 'center', color: theme.textSecondary },
    button: {
      minHeight: 48,
      justifyContent: 'center',
      paddingHorizontal: 32,
      borderRadius: 24,
      backgroundColor: theme.button,
    },
    buttonText: { fontSize: 16, fontWeight: '600', color: theme.buttonText },
  });
};
