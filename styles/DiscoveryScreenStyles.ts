import { StyleSheet } from 'react-native';

interface DiscoveryColors {
  text: string;
  icon: string;
  button: string;
  buttonText: string;
}

export const createDiscoveryScreenStyles = (colors: DiscoveryColors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    backButton: {
      marginRight: 16,
      padding: 4,
    },
    /** Empty or failed list. */
    message: {
      marginTop: 24,
      paddingHorizontal: 24,
      alignItems: 'center',
    },
    messageText: {
      color: colors.text,
      textAlign: 'center',
    },
    retryButton: {
      marginTop: 12,
      paddingHorizontal: 18,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: colors.button,
    },
    retryText: {
      color: colors.buttonText,
      fontWeight: '600',
    },
    /** Under the list: loading older snaps, or failed to. */
    footer: {
      paddingVertical: 20,
      alignItems: 'center',
    },
  });
