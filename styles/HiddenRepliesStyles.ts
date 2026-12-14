import { StyleSheet } from 'react-native';
import { getTheme } from '../constants/Colors';

export const createHiddenRepliesStyles = (isDark: boolean) => {
  const theme = getTheme(isDark ? 'dark' : 'light');

  return StyleSheet.create({
    row: {
      marginHorizontal: 16,
      marginVertical: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
    },
    title: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.button,
    },
    hint: {
      marginTop: 4,
      fontSize: 13,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    /** A reply that was hidden, shown on request. */
    hiddenReply: {
      opacity: 0.5,
    },
  });
};

export type HiddenRepliesStyles = ReturnType<typeof createHiddenRepliesStyles>;
