/** A revealed reply is marked, and its "Hide" link hides them all again; other replies are left as they are. */
import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { HiddenReply } from '../../app/components/HiddenRepliesToggle';
import { createHiddenRepliesStyles } from '../../styles/HiddenRepliesStyles';

const styles = createHiddenRepliesStyles(false);
const render = (el: React.ReactElement): ReactTestRenderer => {
  let r!: ReactTestRenderer;
  act(() => { r = create(el); });
  return r;
};
const texts = (r: ReactTestRenderer): string[] => r.root.findAllByType(Text).map(t => String(t.props.children));

it('leaves a reply that was never hidden alone', () => {
  const r = render(<HiddenReply hidden={false} onHide={jest.fn()} styles={styles}><Text>hello</Text></HiddenReply>);
  expect(texts(r)).toEqual(['hello']);
  expect(r.root.findAllByType(TouchableOpacity)).toHaveLength(0);
});

it('marks a revealed reply, and its Hide link hides them again', () => {
  const onHide = jest.fn();
  const r = render(<HiddenReply hidden onHide={onHide} styles={styles}><Text>spam</Text></HiddenReply>);
  expect(texts(r)).toEqual(['Hidden reply', 'Hide', 'spam']);
  expect(r.root.findByType(TouchableOpacity).props.accessibilityLabel).toBe('Hide the hidden replies again');
  act(() => r.root.findByType(TouchableOpacity).props.onPress());
  expect(onHide).toHaveBeenCalledTimes(1);
});
