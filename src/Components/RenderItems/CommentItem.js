import React, { useMemo, useCallback } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Pressable,
} from 'react-native';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import {
  HighlightBlink,
  Loader,
  CommentPhotos,
  getCommentPhotos,
} from '../Common';

const CommentItem = ({
  item,
  isLiked,
  onToggleLike,
  onReplyPress,
  getAvatarSource,
  formatCommentTimestamp,
  renderReplyItem,
  isReplyingHere = false,
  replyMention = '',
  replyText = '',
  onChangeReplyText,
  onSubmitInlineReply,
  onPickReplyMedia,
  replyMedia,
  onRemoveReplyMedia,
  getPhotoUri,
  isSubmittingReply = false,
  isHighlighted,
  onLongPress,
  replies = [],
  totalReplies = 0,
  repliesExpanded = false,
  repliesLoading = false,
  repliesHasMore = false,
  onToggleReplies,
  onLoadMoreReplies,
}) => {
  const textValue = value => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return '';
  };
  const authorName = textValue(item?.user_details?.full_name) || 'User';
  const timeLabel = textValue(formatCommentTimestamp?.(item?.created_at));
  const commentText = textValue(item?.comment);

  const hasEmbeddedReplies =
    Array.isArray(item?.replies) || Array.isArray(item?.reply_comments);

  const nestedReplies = useMemo(() => {
    if (repliesExpanded) {
      return replies.length > 0
        ? replies
        : hasEmbeddedReplies
        ? item.replies ?? item.reply_comments ?? []
        : [];
    }
    return [];
  }, [
    hasEmbeddedReplies,
    item?.replies,
    item?.reply_comments,
    replies,
    repliesExpanded,
  ]);

  const showRepliesToggle =
    totalReplies > 0 ||
    (Array.isArray(item?.replies) && item.replies.length > 0) ||
    (Array.isArray(item?.reply_comments) && item.reply_comments.length > 0);

  const canSend = Boolean(replyText?.trim()) && !isSubmittingReply;

  const handleLongPress = useCallback(
    e => {
      onLongPress?.(item, {
        x: e.nativeEvent.pageX,
        y: e.nativeEvent.pageY,
      });
    },
    [item, onLongPress],
  );

  const medias = item?.medias ?? item?.post_comment_medias;
  const photos = useMemo(
    () => getCommentPhotos(medias, getPhotoUri),
    [medias, getPhotoUri],
  );

  return (
    <View style={styles.commentCard}>
      <HighlightBlink active={isHighlighted} />
      <Pressable
        style={styles.commentMainRow}
        onLongPress={handleLongPress}
        delayLongPress={350}
      >
        <Image
          source={getAvatarSource(item?.user_details?.profile_image)}
          resizeMode="cover"
          style={styles.commentAvatar}
        />

        <View style={styles.commentBodyCol}>
          <View style={styles.commentHeaderLine}>
            <Text style={styles.commentAuthor} numberOfLines={1}>
              {authorName}
            </Text>
            {timeLabel ? (
              <Text style={styles.commentTime} numberOfLines={1}>
                {timeLabel}
              </Text>
            ) : null}
          </View>

          {commentText ? (
            <Text style={styles.commentText}>{commentText}</Text>
          ) : null}

          <CommentPhotos photos={photos} style={styles.commentPhotos} />

          <View style={styles.commentActionsRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onToggleLike(item)}
              hitSlop={styles.hitSlop}
              style={styles.commentActionBtn}
            >
              <Image
                source={isLiked ? ICONS.COMMENT_LIKE : ICONS.COMMENT_UNLIKE}
                resizeMode="contain"
                style={styles.likeIcon}
              />
              {/* {item?.total_likes != null ? (
                <Text style={[styles.likeCount, isLiked && styles.likedCount]}>
                  {item.total_likes}
                </Text>
              ) : null} */}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onReplyPress(item)}
              hitSlop={styles.hitSlop}
              style={styles.commentActionBtn}
            >
              <Image
                source={ICONS.REPLY_ICON}
                resizeMode="contain"
                style={styles.shareIcon}
              />
            </TouchableOpacity>
          </View>

          {isReplyingHere ? (
            <View style={styles.inlineReplyBox}>
              <View style={styles.inlineInputRow}>
                {replyMention ? (
                  <Text style={styles.mentionText} numberOfLines={1}>
                    @{replyMention}
                  </Text>
                ) : null}
                <TextInput
                  value={replyText}
                  onChangeText={onChangeReplyText}
                  placeholder={t(i18nKeys.PLACEHOLDERS.COMMENT)}
                  placeholderTextColor={COLORS.TEXT_SECONDARY}
                  style={styles.inlineTextInput}
                  multiline={true}
                  scrollEnabled
                  textAlignVertical="top"
                  autoFocus
                  maxLength={500}
                />
              </View>

              <CommentPhotos
                photos={replyMedia}
                onRemove={onRemoveReplyMedia}
                size={METRICS.s(56)}
                style={styles.replyPickedPhotos}
                disabled={isSubmittingReply}
              />

              <View style={styles.inlineFooterRow}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={onPickReplyMedia}
                  hitSlop={styles.hitSlop}
                  style={styles.mediaPickerCircle}
                  disabled={isSubmittingReply}
                >
                  <Image
                    source={ICONS.COMMENT_MEDIA}
                    resizeMode="contain"
                    style={styles.mediaPickerIcon}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onSubmitInlineReply}
                  disabled={!canSend}
                  style={[
                    styles.sendCircleBtn,
                    !canSend && styles.sendCircleBtnDisabled,
                  ]}
                >
                  <Image
                    source={ICONS.SEND}
                    resizeMode="contain"
                    style={styles.sendIcon}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {showRepliesToggle ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onToggleReplies?.(item)}
              disabled={repliesLoading}
              hitSlop={styles.hitSlop}
              style={styles.repliesToggle}
            >
              <View style={styles.repliesToggleLine} />
              <Text style={styles.repliesToggleText}>
                {repliesExpanded
                  ? t(i18nKeys.BUTTONS.HIDE_REPLIES)
                  : `View ${totalReplies} ${
                      totalReplies === 1 ? 'reply' : 'replies'
                    }`}
              </Text>
              {repliesLoading ? <Loader /> : null}
            </TouchableOpacity>
          ) : null}

          {nestedReplies.length > 0 ? (
            <View style={styles.repliesContainer}>
              {nestedReplies.map(renderReplyItem)}
              {repliesHasMore ? (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onLoadMoreReplies?.(item)}
                  disabled={repliesLoading}
                  hitSlop={styles.hitSlop}
                >
                  <Text style={styles.repliesToggleText}>
                    {repliesLoading
                      ? t(i18nKeys.TEXTS.LOADING)
                      : t(i18nKeys.TEXTS.VIEW_REPLIES)}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
};

export default React.memo(CommentItem);

const styles = StyleSheet.create({
  commentCard: {
    paddingVertical: METRICS.ms(14),
  },
  commentMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: METRICS.ms(12),
  },
  commentAvatar: {
    width: METRICS.s(42),
    height: METRICS.s(42),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  commentBodyCol: {
    flex: 1,
  },
  commentHeaderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: METRICS.ms(8),
  },
  commentAuthor: {
    flex: 1,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  commentTime: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  commentText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(18),
    marginTop: METRICS.ms(4),
  },
  commentActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(16),
    marginTop: METRICS.ms(8),
  },
  commentActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(4),
  },
  likeIcon: {
    width: METRICS.s(18),
    height: METRICS.s(18),
  },
  shareIcon: {
    width: METRICS.s(14),
    height: METRICS.s(14),
  },
  likeCount: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  likedCount: {
    color: COLORS.PRIMARY,
  },
  inlineReplyBox: {
    marginTop: METRICS.ms(10),
    borderWidth: 1,
    borderColor: COLORS.LIGHT_BLUE_50,
    backgroundColor: COLORS.LIGHT_BLUE_10,
    borderRadius: METRICS.ms(16),
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.ms(10),
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  mentionText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
    marginRight: METRICS.ms(4),
    lineHeight: METRICS.ms(18),
  },
  inlineTextInput: {
    flex: 1,
    minHeight: METRICS.s(36),
    maxHeight: METRICS.s(90),
    padding: 0,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(16),
  },
  inlineFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: METRICS.ms(10),
  },
  mediaPickerCircle: {
    width: METRICS.s(30),
    height: METRICS.s(30),
    borderRadius: 999,
    backgroundColor: COLORS.WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repliesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(8),
    marginTop: METRICS.ms(10),
  },
  repliesToggleLine: {
    width: METRICS.s(24),
    height: 1,
    backgroundColor: COLORS.BORDER,
  },
  repliesToggleText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_SECONDARY,
  },
  mediaPickerIcon: {
    width: '100%',
    height: '100%',
  },
  sendCircleBtn: {
    width: METRICS.s(30),
    height: METRICS.s(30),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendCircleBtnDisabled: {
    opacity: 0.45,
  },
  sendIcon: {
    width: '100%',
    height: '100%',
  },
  repliesContainer: {
    marginTop: METRICS.ms(12),
    gap: METRICS.ms(10),
  },
  commentPhotos: {
    marginTop: METRICS.ms(8),
  },
  replyPickedPhotos: {
    marginTop: METRICS.ms(10),
  },
  hitSlop: {
    top: 6,
    bottom: 6,
    left: 6,
    right: 6,
  },
});
