import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS, IMAGES } from '../../Config';

const BADGE_STYLES = {
  1: {
    label: 'Question',
    bgColor: '#FFF1C9',
    textColor: '#B87A00',
  },
  2: {
    label: 'Free Items',
    bgColor: '#D1FADF',
    textColor: '#027A48',
  },
  3: {
    label: 'Borrow',
    bgColor: '#E5E7EB',
    textColor: '#4B5563',
  },
  4: {
    label: 'Swap',
    bgColor: '#E8D9FF',
    textColor: '#6D28D9',
  },
  5: {
    label: 'Tips',
    bgColor: '#FFD6EC',
    textColor: '#C22574',
  },
  6: {
    label: 'Local Bargains',
    bgColor: '#FFE0CC',
    textColor: '#D95D1A',
  },
  7: {
    label: 'Admin',
    bgColor: '#DCE8FF',
    textColor: COLORS.PRIMARY,
  },
};

const formatRelativeTime = isoString => {
  if (!isoString) return 'Just now';
  const createdTime = new Date(isoString).getTime();
  if (Number.isNaN(createdTime)) return 'Just now';

  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - createdTime) / 1000),
  );
  if (diffSeconds < 60) return 'Just now';

  const diffMins = Math.floor(diffSeconds / 60);
  if (diffMins < 60)
    return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24)
    return `${diffHours} ${diffHours === 1 ? 'hr' : 'hrs'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30)
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;

  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} ${diffMonths === 1 ? 'mo' : 'mos'} ago`;
};

const buildS3MediaUrl = (fileName, mediaBaseUrl, folderKey) => {
  if (!fileName) return null;
  const str = String(fileName);
  if (
    str.startsWith('http://') ||
    str.startsWith('https://') ||
    str.startsWith('file://') ||
    str.startsWith('content://')
  ) {
    return str;
  }

  const base = (mediaBaseUrl?.baseUrl || '').replace(/\/+$/, '');
  const folder = (mediaBaseUrl?.[folderKey] || folderKey || '').replace(
    /^\/+|\/+$/g,
    '',
  );
  const cleanName = str.replace(/^\/+/, '');

  return [base, folder, cleanName].filter(Boolean).join('/');
};

const PostCard = ({
  item,
  mediaBaseUrl,
  onHelpfulPress,
  onCommentPress,
  onSharePress,
  onMorePress,
  onMediaPress,
}) => {
  const isPinnedPost = Number(item?.is_pinned) === 1;
  const isAdminPost =
    Number(item?.user_details?.is_admin) === 1 || Number(item?.post_type) === 7;

  const badgeConfig = useMemo(() => {
    if (isAdminPost && Number(item?.post_type) === 7) {
      return BADGE_STYLES[7];
    }
    return (
      BADGE_STYLES[Number(item?.post_type)] ||
      (isAdminPost ? BADGE_STYLES[7] : BADGE_STYLES[1])
    );
  }, [item?.post_type, isAdminPost]);

  const authorName = item?.user_details?.full_name || 'User';
  const districtLabel = item?.districts?.[0]?.district_code || 'M1';
  const timeAgo = useMemo(
    () => formatRelativeTime(item?.created_at),
    [item?.created_at],
  );

  const avatarSource = useMemo(() => {
    const profileImg = item?.user_details?.profile_image;
    const avatarUrl = buildS3MediaUrl(
      profileImg,
      mediaBaseUrl,
      'profile_image',
    );
    if (avatarUrl) return { uri: avatarUrl };
    return ICONS.PROFILE_SELECTED || ICONS.LOGO_512;
  }, [item?.user_details?.profile_image, mediaBaseUrl]);

  const postMedias = Array.isArray(item?.post_medias) ? item.post_medias : [];
  const firstMedia = postMedias.length > 0 ? postMedias[0] : null;
  const extraMediaCount = postMedias.length > 1 ? postMedias.length - 1 : 0;

  const thumbnailUri = useMemo(() => {
    if (!firstMedia) return null;
    const isVideo = firstMedia.media_type === 'video';

    if (isVideo && firstMedia.thumbnail_image) {
      return buildS3MediaUrl(
        firstMedia.thumbnail_image,
        mediaBaseUrl,
        'thumbnail',
      );
    }

    const fileName = firstMedia.thumbnail_image || firstMedia.media;
    return buildS3MediaUrl(fileName, mediaBaseUrl, 'post_media');
  }, [firstMedia, mediaBaseUrl]);

  const isHelpfulActive = Boolean(item?.is_liked);
  const showShareAction = !isPinnedPost;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.authorLeft}>
          <Image
            source={avatarSource}
            resizeMode="cover"
            style={styles.avatar}
          />

          <View style={styles.authorMeta}>
            <View style={styles.nameBadgeRow}>
              <Text style={styles.authorName} numberOfLines={1}>
                {authorName}
              </Text>
              <View
                style={[
                  styles.badgePill,
                  { backgroundColor: badgeConfig.bgColor },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: badgeConfig.textColor }]}
                  numberOfLines={1}
                >
                  {badgeConfig.label}
                </Text>
              </View>
            </View>

            {isPinnedPost ? (
              <Text style={styles.subMetaText} numberOfLines={1}>
                Pinned
              </Text>
            ) : (
              <Text style={styles.subMetaText} numberOfLines={1}>
                {districtLabel} | {timeAgo}
              </Text>
            )}
          </View>
        </View>

        {thumbnailUri ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onMediaPress?.(item, firstMedia)}
            style={styles.thumbWrapper}
          >
            <Image
              source={{ uri: thumbnailUri }}
              resizeMode="cover"
              style={styles.thumbImage}
            />
            {extraMediaCount > 0 ? (
              <View style={[styles.moreMediaOverlay, StyleSheet.absoluteFill]}>
                <Text style={styles.moreMediaText}>+{extraMediaCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Body Copy */}
      {item?.post_text ? (
        <Text style={styles.bodyText}>{item.post_text}</Text>
      ) : null}

      {/* Divider */}
      <View style={styles.divider} />

      {/* Bottom Action Bar */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onHelpfulPress?.(item)}
        >
          <Image source={ICONS.HELPFUL} resizeMode="cover" />
          <Text
            numberOfLines={1}
            style={[
              styles.actionLabel,
              isHelpfulActive && styles.activeActionTint,
            ]}
          >
            Helpful
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onCommentPress?.(item)}
        >
          <Image source={ICONS.COMMENT} resizeMode="cover" />
          <Text numberOfLines={1} style={styles.actionLabel}>
            Comment
          </Text>
        </TouchableOpacity>

        {showShareAction ? (
          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.75}
            onPress={() => onSharePress?.(item)}
          >
            <Image source={ICONS.SHARE} resizeMode="cover" />
            <Text numberOfLines={1} style={styles.actionLabel}>
              Share
            </Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onMorePress?.(item)}
        >
          <Image source={ICONS.MORE} resizeMode="cover" />
          <Text numberOfLines={1} style={styles.actionLabel}>
            More
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default PostCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    paddingTop: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(14),
    paddingBottom: METRICS.ms(10),
    marginBottom: METRICS.ms(12),
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: METRICS.ms(10),
  },
  authorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: METRICS.ms(10),
  },
  avatar: {
    width: METRICS.s(42),
    height: METRICS.s(42),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  authorMeta: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: METRICS.ms(6),
  },
  authorName: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  badgePill: {
    paddingHorizontal: METRICS.ms(8),
    paddingVertical: METRICS.ms(2),
    borderRadius: 999,
  },
  badgeText: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subMetaText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.ms(2),
  },
  thumbWrapper: {
    position: 'relative',
    width: METRICS.s(54),
    height: METRICS.s(44),
    borderRadius: METRICS.ms(8),
    overflow: 'hidden',
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  moreMediaOverlay: {
    backgroundColor: COLORS.MODAL_OVERLAY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreMediaText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  bodyText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(18),
    marginTop: METRICS.ms(10),
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
    marginTop: METRICS.ms(12),
    marginBottom: METRICS.ms(8),
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.ms(4),
    paddingHorizontal: METRICS.ms(4),
    gap: METRICS.ms(4),
  },
  actionIconText: {
    fontSize: METRICS.ms(12),
    color: COLORS.TEXT_SECONDARY,
  },
  actionLabel: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  activeActionTint: {
    color: COLORS.PRIMARY,
  },
});
