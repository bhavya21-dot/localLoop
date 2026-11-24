import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import { buildPresignedUrl, getMediaCredentials } from '../../Helpers/S3Upload';
import { i18nKeys } from '../../i18n/locales/keys';
import { useTranslation } from 'react-i18next';

const BADGE_STYLES = {
  1: {
    label: 'Question',
    bgColor: COLORS.BADGE_QUESTION_BG,
    textColor: COLORS.BADGE_QUESTION_TEXT,
  },
  2: {
    label: 'Free Items',
    bgColor: COLORS.BADGE_FREE_ITEMS_BG,
    textColor: COLORS.BADGE_FREE_ITEMS_TEXT,
  },
  3: {
    label: 'Borrow',
    bgColor: COLORS.BADGE_BORROW_BG,
    textColor: COLORS.BADGE_BORROW_TEXT,
  },
  4: {
    label: 'Swap',
    bgColor: COLORS.BADGE_SWAP_BG,
    textColor: COLORS.BADGE_SWAP_TEXT,
  },
  5: {
    label: 'Tips',
    bgColor: COLORS.BADGE_TIPS_BG,
    textColor: COLORS.BADGE_TIPS_TEXT,
  },
  6: {
    label: 'Local Bargains',
    bgColor: COLORS.BADGE_BARGAINS_BG,
    textColor: COLORS.BADGE_BARGAINS_TEXT,
  },
  7: {
    label: 'Admin',
    bgColor: COLORS.BADGE_ADMIN_BG,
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

const formatCountLabel = (baseLabel, count) => {
  const num = Number(count) || 0;
  return num > 0 ? `${baseLabel} (${num})` : baseLabel;
};

const resolveS3MediaUri = (fileName, mediaBaseUrl, config, folderKey) => {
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

  const isObj = typeof mediaBaseUrl === 'object' && mediaBaseUrl !== null;
  const folder = String(
    (isObj && mediaBaseUrl[folderKey]) || folderKey || '',
  ).replace(/^\/+|\/+$/g, '');
  const cleanName = str.replace(/^\/+/, '');
  const key = [folder, cleanName].filter(Boolean).join('/');

  const bucket = isObj ? mediaBaseUrl.bucket_name : null;
  const region = isObj ? mediaBaseUrl.bucket_region : null;

  if (config && bucket && region && key) {
    try {
      const { accessKeyId, secretAccessKey } = getMediaCredentials(config);
      return buildPresignedUrl({
        method: 'GET',
        bucket,
        region,
        key,
        accessKeyId,
        secretAccessKey,
        expires: 3600,
      });
    } catch (err) {
      console.log('Failed to sign S3 GET URL:', err);
    }
  }

  const rawBase = isObj ? mediaBaseUrl.baseUrl : mediaBaseUrl;
  const base = String(rawBase || '').replace(/\/+$/, '');
  return [base, key].filter(Boolean).join('/');
};

const PostCard = ({
  item,
  mediaBaseUrl,
  config,
  onHelpfulPress,
  onCommentPress,
  onSharePress,
  onMorePress,
  onMediaPress,
}) => {
  const { t } = useTranslation();
  const [thumbFailed, setThumbFailed] = useState(false);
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
    const avatarUrl = resolveS3MediaUri(
      profileImg,
      mediaBaseUrl,
      config,
      'profile_image',
    );
    if (avatarUrl) return { uri: avatarUrl };
    return ICONS.PROFILE_SELECTED || ICONS.LOGO_512;
  }, [item?.user_details?.profile_image, mediaBaseUrl, config]);

  const postMedias = Array.isArray(item?.post_medias) ? item.post_medias : [];
  const firstMedia = postMedias.length > 0 ? postMedias[0] : null;
  const extraMediaCount = postMedias.length > 1 ? postMedias.length - 1 : 0;

  const thumbnailUri = useMemo(() => {
    if (!firstMedia) return null;
    if (firstMedia.thumbnail_image && !thumbFailed) {
      return resolveS3MediaUri(
        firstMedia.thumbnail_image,
        mediaBaseUrl,
        config,
        'thumbnail',
      );
    }
    return resolveS3MediaUri(
      firstMedia.media,
      mediaBaseUrl,
      config,
      'post_media',
    );
  }, [firstMedia, mediaBaseUrl, config, thumbFailed]);

  //console.log('first media:', JSON.stringify(firstMedia));

  const isHelpfulActive = Boolean(item?.is_liked);
  const showShareAction = !isPinnedPost;
  const helpfulLabel = formatCountLabel(t(i18nKeys.LABELS.HELPFUL)); // add item?.total_likes (if ever need to include like count)
  const commentLabel = formatCountLabel(t(i18nKeys.LABELS.COMMENT)); // add item?.total_comments (if ever need to include comment count)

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
              source={ICONS.PROFILE_PLACEHOLDER} // { uri: thumbnailUri }
              resizeMode="cover"
              style={styles.thumbImage}
              onError={e => {
                console.log('PostCard image load error:', e.nativeEvent?.error);
                setThumbFailed(true);
              }}
            />
            {extraMediaCount > 0 ? (
              <View style={[styles.moreMediaOverlay, StyleSheet.absoluteFill]}>
                <Text style={styles.moreMediaText}>+{extraMediaCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {item?.post_text ? (
        <Text style={styles.bodyText}>{item.post_text}</Text>
      ) : null}

      <View style={styles.divider} />

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onHelpfulPress?.(item)}
        >
          <Image
            source={isHelpfulActive ? ICONS.HELPFUL_SELECTED : ICONS.HELPFUL}
            resizeMode="contain"
            style={styles.actionIcon}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.actionLabel,
              isHelpfulActive && styles.activeActionTint,
            ]}
          >
            {helpfulLabel}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onCommentPress?.(item)}
        >
          <Image
            source={ICONS.COMMENT_POST}
            resizeMode="contain"
            style={styles.actionIcon}
          />
          <Text numberOfLines={1} style={styles.actionLabel}>
            {commentLabel}
          </Text>
        </TouchableOpacity>

        {showShareAction ? (
          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.75}
            onPress={() => onSharePress?.(item)}
          >
            <Image
              source={ICONS.SHARE}
              resizeMode="contain"
              style={styles.actionIcon}
            />
            <Text numberOfLines={1} style={styles.actionLabel}>
              {t(i18nKeys.LABELS.SHARE)}
            </Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.75}
          onPress={() => onMorePress?.(item)}
        >
          <Image
            source={ICONS.MORE}
            resizeMode="contain"
            style={styles.actionIcon}
          />
          <Text numberOfLines={1} style={styles.actionLabel}>
            {t(i18nKeys.LABELS.MORE)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default PostCard;

const styles = StyleSheet.create({
  card: {
    minHeight: METRICS.s(135),
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    paddingTop: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(14),
    paddingBottom: METRICS.ms(12),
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
  actionIcon: {
    width: METRICS.s(14),
    height: METRICS.s(14),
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
