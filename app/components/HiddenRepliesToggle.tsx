import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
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

interface HiddenReplyProps {
  /** Whether this reply is one of the hidden ones, being shown. */
  hidden: boolean;
  /** Hides every revealed reply again. */
  onHide: () => void;
  styles: HiddenRepliesStyles;
  children: React.ReactNode;
}

/** A reply as is, or, if it was hidden, faded with a "Hide" link over it. */
export const HiddenReply: React.FC<HiddenReplyProps> = ({ hidden, onHide, styles, children }) => {
  if (!hidden) return <>{children}</>;
  return (
    <View>
      <View style={styles.replyBar}>
        <Text style={styles.replyBarText}>Hidden reply</Text>
        <TouchableOpacity
          onPress={onHide}
          accessibilityRole="button"
          accessibilityLabel="Hide the hidden replies again"
          hitSlop={8}
        >
          <Text style={styles.replyBarLink}>Hide</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.hiddenReply}>{children}</View>
    </View>
  );
};
