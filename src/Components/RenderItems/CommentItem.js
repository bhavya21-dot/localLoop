import React, { memo, useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';

const HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 };

const CommentItem = ({
  item,
  isLiked,
  onToggleLike,
  onReplyPress,
  getAvatarSource,
  formatCommentTimestamp,
  renderReplyItem,
}) => {
  const authorName = item?.user_details?.full_name || 'User';
  const timeLabel = formatCommentTimestamp?.(item?.created_at);

  const nestedReplies = useMemo(() => {
    if (Array.isArray(item?.replies)) return item.replies;
    if (Array.isArray(item?.reply_comments)) return item.reply_comments;
    return [];
  }, [item?.replies, item?.reply_comments]);

  return (
    <View style={styles.commentCard}>
      <View style={styles.commentMainRow}>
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

          {item?.comment ? (
            <Text style={styles.commentText}>{item.comment}</Text>
          ) : null}

          <View style={styles.commentActionsRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onToggleLike(item)}
              hitSlop={HIT_SLOP}
              style={styles.commentActionBtn}
            >
              <Image
                source={isLiked ? ICONS.COMMENT_LIKE : ICONS.COMMENT_UNLIKE}
                resizeMode="cover"
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onReplyPress(item)}
              hitSlop={HIT_SLOP}
              style={styles.commentActionBtn}
            >
              <Image source={ICONS.REPLY_ICON} resizeMode="cover" />
            </TouchableOpacity>
          </View>

          {nestedReplies.length > 0 ? (
            <View style={styles.repliesContainer}>
              {nestedReplies.map(renderReplyItem)}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export default CommentItem;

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
  replyGlyph: {
    fontSize: METRICS.ms(15),
    color: COLORS.TEXT_DARK,
  },
  repliesContainer: {
    marginTop: METRICS.ms(12),
    gap: METRICS.ms(10),
  },
});
