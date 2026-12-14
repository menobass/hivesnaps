import React, { useEffect, useMemo, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import {
  View,
  FlatList,
  Text,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { avatarService } from '../../services/AvatarService';
import { hasUserVoted } from '../../utils/votes';
import { useHashtagSnaps } from '../../hooks/useHashtagSnaps';
import type { HashtagSnap } from '../../services/hashtagSearchService';
import { createDiscoveryScreenStyles } from '../../styles/DiscoveryScreenStyles';
import { useHiveData } from '../../hooks/useHiveData';
import { useUpvote } from '../../hooks/useUpvote';
import { useMutedAccounts } from '../../hooks/useMutedAccounts';
import { useCurrentUser } from '../../store/context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Snap from '../components/Snap';
import UpvoteModal from '../../components/UpvoteModal';
import { getPostPayout } from '../../utils/payout';

// Use local twitterColors definition (copied from FeedScreen)
const twitterColors = {
  light: {
    background: '#fff',
    text: '#14171A',
    button: '#1DA1F2',
    buttonText: '#fff',
    buttonInactive: '#AAB8C2',
    icon: '#657786',
    fab: '#1DA1F2',
    fabIcon: '#fff',
    border: '#E1E8ED',
    username: '#1DA1F2',
    reward: '#FFD700',
    error: '#FF3B30',
    footer: '#F5F8FA',
    bubble: '#f0f0f0',
  },
  dark: {
    background: '#15202B',
    text: '#fff',
    button: '#1DA1F2',
    buttonText: '#fff',
    buttonInactive: '#38444D',
    icon: '#8899A6',
    fab: '#1DA1F2',
    fabIcon: '#fff',
    border: '#38444D',
    username: '#1DA1F2',
    reward: '#FFD700',
    error: '#FF3B30',
    footer: '#22303C',
    bubble: '#192734',
  },
};

/** Hive's avatar URL, for when the avatar service has none cached yet. */
const getAvatarUrl = (username: string): string => `https://images.hive.blog/u/${username}/avatar/original`;

const DiscoveryScreen = () => {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = twitterColors[colorScheme];
  const styles = useMemo(() => createDiscoveryScreenStyles(colors), [colors]);
  const router = useRouter();
  const { hashtag } = useLocalSearchParams<{ hashtag: string }>();
  const currentUsername = useCurrentUser();

  // Snaps tagged #hashtag, newest first, from PeakD's tag index; older ones load on scroll.
  const tagged = useHashtagSnaps(hashtag);
  const { mutedList } = useMutedAccounts(currentUsername);
  const visibleSnaps = useMemo(
    () =>
      tagged.snaps
        .filter(s => !mutedList?.includes(s.author))
        .map(s => ({
          ...s,
          avatarUrl: avatarService.getCachedAvatarUrl(s.author) || getAvatarUrl(s.author),
          hasUpvoted: s.hasUpvoted ?? hasUserVoted(s.active_votes, currentUsername),
        })),
    [tagged.snaps, mutedList, currentUsername]
  );

  // Warm the avatar cache for whoever turns up.
  useEffect(() => {
    const authors = Array.from(new Set(tagged.snaps.map(s => s.author)));
    if (authors.length) avatarService.preloadAvatars(authors).catch(() => {});
  }, [tagged.snaps]);

  const { medianPrice, rewardFund } = useHiveData();

  const { updateSnap } = tagged;
  const updateSnapInList = useCallback(
    (author: string, permlink: string, updates: Partial<HashtagSnap>): void =>
      updateSnap(author, permlink, { ...updates, hasUpvoted: true }),
    [updateSnap]
  );

  const {
    upvoteModalVisible,
    voteWeight,
    voteWeightLoading,
    upvoteLoading,
    upvoteSuccess,
    voteValue,
    openUpvoteModal,
    closeUpvoteModal,
    setVoteWeight,
    confirmUpvote,
  } = useUpvote(currentUsername, rewardFund, medianPrice, updateSnapInList);

  const handleUpvotePress = ({ author, permlink }: { author: string; permlink: string }) => {
    const snap = tagged.snaps.find(s => s.author === author && s.permlink === permlink);
    openUpvoteModal({ author, permlink, snap });
  };

  // Handle edit press
  const handleEditPress = (snapData: {
    author: string;
    permlink: string;
    body: string;
  }) => {
    router.push({
      pathname: '/screens/ComposeScreen',
      params: {
        mode: 'edit',
        parentAuthor: snapData.author,
        parentPermlink: snapData.permlink,
        initialText: snapData.body
      }
    });
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: insets.top,
      }}
    >
      {/* Upvote Modal */}
      <UpvoteModal
        visible={upvoteModalVisible}
        voteWeight={voteWeight}
        voteValue={voteValue}
        voteWeightLoading={voteWeightLoading}
        upvoteLoading={upvoteLoading}
        upvoteSuccess={upvoteSuccess}
        onClose={closeUpvoteModal}
        onConfirm={confirmUpvote}
        onVoteWeightChange={setVoteWeight}
        colors={colors}
      />

      {/* Header with back arrow */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <FontAwesome name='arrow-left' size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.text }}>
          #{hashtag} Snaps
        </Text>
      </View>
      {/* Until the mute list is in, a muted author's snap could show up. */}
      {(tagged.loading && tagged.snaps.length === 0) || mutedList === null ? (
        <ActivityIndicator
          size='large'
          color={colors.button}
          style={{ marginTop: 40 }}
        />
      ) : tagged.error && tagged.snaps.length === 0 ? (
        <View style={styles.message}>
          <Text style={styles.messageText}>{tagged.error}</Text>
          <TouchableOpacity onPress={tagged.retry} style={styles.retryButton} accessibilityRole='button'>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : visibleSnaps.length === 0 && !tagged.hasMore ? (
        <Text style={[styles.messageText, styles.message]}>
          No snaps found for this hashtag.
        </Text>
      ) : (
        <FlatList
          data={visibleSnaps}
          keyExtractor={item => item.author + '-' + item.permlink}
          renderItem={({ item }) => {
            // Create snap object from discovery item
            const snapData = {
              author: item.author,
              avatarUrl: item.avatarUrl,
              body: item.body,
              created: item.created,
              voteCount: item.net_votes || 0,
              replyCount: item.children || 0,
              payout: getPostPayout(item),
              permlink: item.permlink,
              hasUpvoted: item.hasUpvoted,
              community: typeof (item as any).category === 'string' && /^hive-\d+$/i.test((item as any).category) ? (item as any).category : undefined,
              // Include metadata fields needed for HiveSnaps badge detection
              json_metadata: item.json_metadata,
              posting_json_metadata: item.posting_json_metadata,
            };

            return (
              <Snap
                snap={snapData}
                onUpvotePress={handleUpvotePress}
                onSpeechBubblePress={() => {
                  router.push({
                    pathname: '/screens/ConversationScreen',
                    params: { author: item.author, permlink: item.permlink },
                  });
                }}
                onContentPress={() => {
                  router.push({
                    pathname: '/screens/ConversationScreen',
                    params: { author: item.author, permlink: item.permlink },
                  });
                }}
                onUserPress={username => {
                  router.push(`/screens/ProfileScreen?username=${username}` as any);
                }}
                showAuthor
                onHashtagPress={tag => {
                  router.push({
                    pathname: '/screens/DiscoveryScreen',
                    params: { hashtag: tag },
                  });
                }}
                onEditPress={handleEditPress}
                onResnapPress={(author, permlink) => {
                  const snapUrl = `https://hive.blog/@${author}/${permlink}`;
                  router.push({
                    pathname: '/screens/ComposeScreen',
                    params: { resnapUrl: snapUrl },
                  });
                }}
                currentUsername={currentUsername}
              />
            );
          }}
          contentContainerStyle={{ paddingBottom: 80 }}
          style={{ width: '100%' }}
          refreshing={tagged.loading}
          onRefresh={tagged.refresh}
          onEndReached={tagged.loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            tagged.loadingMore ? (
              <ActivityIndicator color={colors.button} style={styles.footer} />
            ) : tagged.error ? (
              <View style={styles.footer}>
                <Text style={styles.messageText}>Couldn’t load older snaps.</Text>
                <TouchableOpacity onPress={tagged.retry} style={styles.retryButton} accessibilityRole='button'>
                  <Text style={styles.retryText}>Try again</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}

      {/* Edit Modal removed - now using ComposeScreen */}
    </View>
  );
};

export default DiscoveryScreen;
