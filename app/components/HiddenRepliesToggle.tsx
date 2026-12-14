import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import type { HiddenRepliesStyles } from '../../styles/HiddenRepliesStyles';

interface Props {
  count: number;
  shown: boolean;
  onToggle: () => void;
  styles: HiddenRepliesStyles;
}

/** "2 replies hidden · Show": muted accounts and content filters, shown on request. */
const HiddenRepliesToggle: React.FC<Props> = ({ count, shown, onToggle, styles }) => {
  const replies = count === 1 ? 'reply' : 'replies';
  return (
    <TouchableOpacity style={styles.row} onPress={onToggle} accessibilityRole="button">
      <Text style={styles.title}>
        {shown ? `Hide ${count} ${replies} again` : `${count} ${replies} hidden · Show`}
      </Text>
      <Text style={styles.hint}>From muted accounts or your content filters.</Text>
    </TouchableOpacity>
  );
};

export default HiddenRepliesToggle;
