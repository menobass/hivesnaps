import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import type { WhisperState } from '../../hooks/useWhisper';
import { getTheme, palette } from '../../constants/Colors';
import { createDictateButtonStyles } from '../../styles/DictateButtonStyles';

interface DictateButtonProps {
  state: WhisperState;
  isDark: boolean;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
}

/** Starts and stops dictation, and shows how long it has been listening. */
export default function DictateButton({ state, isDark, disabled, onStart, onStop }: DictateButtonProps) {
  const styles = useMemo(() => createDictateButtonStyles(isDark), [isDark]);
  const theme = getTheme(isDark ? 'dark' : 'light');
  const recording = state === 'recording';
  // Stop works while the microphone is being set up, too.
  const listening = recording || state === 'starting';
  const writing = state === 'transcribing';
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setSeconds(0);
    if (!recording) return;
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(timer);
  }, [recording]);

  const elapsed = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <Pressable
      style={[styles.button, listening && styles.recording, disabled && styles.disabled]}
      onPress={listening ? onStop : onStart}
      disabled={disabled || writing}
      accessibilityRole='button'
      accessibilityLabel={listening ? 'Stop dictation' : writing ? 'Writing your words' : 'Dictate text'}
      accessibilityState={{ disabled: disabled || writing, busy: writing }}
    >
      {writing ? (
        <ActivityIndicator size='small' color={theme.button} />
      ) : (
        <FontAwesome
          name={listening ? 'stop' : 'commenting-o'}
          size={16}
          color={listening ? palette.white : theme.button}
        />
      )}
      <Text style={[styles.label, listening && styles.recordingLabel]}>
        {recording ? `Listening ${elapsed}` : listening ? 'Starting…' : writing ? 'Writing…' : 'Dictate'}
      </Text>
    </Pressable>
  );
}
