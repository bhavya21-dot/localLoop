import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import { resolveMediaUri, formatRelativeTime } from '../../Helpers';
import { i18nKeys } from '../../i18n/locales/keys';
import { t } from 'i18next';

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

const formatCountLabel = (baseLabel, count) => {
  const num = Number(count) || 0;
  return num > 0 ? `${baseLabel} (${num})` : baseLabel;
};

const MAX_BODY_LINES = 3;
// Room kept free on line 3 for "…  More" (in average characters).
const SUFFIX_CHARS = 7;

// rawText -> collapsed string (needs "More") | null (fits in 3 lines).
// Lets remounted cards skip the hidden measuring pass.
const measureCache = new Map();
const MEASURE_CACHE_MAX = 300;

const PostCard = ({
  item,
  mediaBaseUrl,
  config,
  onPress,
  onHelpfulPress,
  onCommentPress,
  onSharePress,
  onMorePress,
  onMediaPress,
}) => {
  /* ----------------------------------------------------------------
  SCREEN STATE & DERIVED DATA
  -------------------------------------------------------------------*/

  const [thumbFailed, setThumbFailed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [failedAvatarUri, setFailedAvatarUri] = useState(null);

  const bodyWidthRef = useRef(0);

  const isDeal = item?.is_local_deal != null;
  const rawText = item?.post_text || item?.description || '';
  const needsMeasuring = rawText.length > 45 || rawText.includes('\n');

  // undefined = not measured yet, null = fits in 3 lines, string = collapsed text
  const [measured, setMeasured] = useState(() => measureCache.get(rawText));
  const collapsedText = typeof measured === 'string' ? measured : null;
  const showMore = needsMeasuring && collapsedText != null;
  const isMeasuring = needsMeasuring && measured === undefined;

  useEffect(() => {
    setIsExpanded(false);
    setMeasured(measureCache.get(rawText));
  }, [item?.id, rawText]);

  const handleMeasureLayout = useCallback(
    e => {
      const lines = e.nativeEvent?.lines ?? [];
      let result = null;

      if (lines.length > MAX_BODY_LINES) {
        const kept = lines.slice(0, MAX_BODY_LINES);
        const last = kept[MAX_BODY_LINES - 1];
        const lastText = last.text.replace(/\s+$/, '');
        const fullWidth =
          bodyWidthRef.current || Math.max(...lines.map(line => line.width));

        const avgChar = lastText.length > 0 ? last.width / lastText.length : 0;
        const room = fullWidth - last.width;
        const needed = avgChar * SUFFIX_CHARS;
        const cut =
          avgChar > 0 && room < needed
            ? Math.ceil((needed - room) / avgChar)
            : 0;

        const head = kept
          .slice(0, -1)
          .map(line => line.text)
          .join('');
        const tail = lastText
          .slice(0, Math.max(0, lastText.length - cut))
          .replace(/\s+$/, '');
        result = `${head}${tail}…`;
      }

      if (measureCache.size >= MEASURE_CACHE_MAX) measureCache.clear();
      measureCache.set(rawText, result);
      setMeasured(result);
    },
    [rawText],
  );

  const handleToggleExpand = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  // If "… More" wrapped past line 3, trim a couple of characters and re-check.
  const handleVisibleLayout = useCallback(
    e => {
      if (isExpanded || typeof measured !== 'string') return;
      const lines = e.nativeEvent?.lines ?? [];
      if (lines.length <= MAX_BODY_LINES) return;

      const body = measured.slice(0, -1).replace(/\s+$/, ''); // drop the "…"
      if (body.length <= 2) return;

      const next = `${body.slice(0, -2).replace(/\s+$/, '')}…`;
      measureCache.set(rawText, next);
      setMeasured(next);
    },
    [isExpanded, measured, rawText],
  );

  const handleBodyLayout = useCallback(e => {
    bodyWidthRef.current = e.nativeEvent.layout.width;
  }, []);

  const isPinnedPost = Number(item?.is_pinned) === 1;
  const isAdminPost =
    Number(item?.user_details?.is_admin) === 1 || Number(item?.post_type) === 7;

  const badgeConfig = useMemo(() => {
    if (isDeal) {
      return {
        ...BADGE_STYLES[6],
        label: item.is_local_deal ? 'Local Deal' : 'Deal',
      };
    }
    if (isAdminPost && Number(item?.post_type) === 7) {
      return BADGE_STYLES[7];
    }
    return (
      BADGE_STYLES[Number(item?.post_type)] ||
      (isAdminPost ? BADGE_STYLES[7] : BADGE_STYLES[1])
    );
  }, [item?.is_local_deal, item?.post_type, isAdminPost, isDeal]);

  const authorName = item?.user_details?.full_name || 'User';
  const districtLabel = item?.districts?.[0]?.district_code || '-';
  const timeAgo = useMemo(
    () => formatRelativeTime(item?.created_at),
    [item?.created_at],
  );

  const avatarSource = useMemo(() => {
    const profileImg = item?.user_details?.profile_image;
    const avatarUrl = resolveMediaUri(
      profileImg,
      mediaBaseUrl,
      config,
      'profile_image',
    );
    if (avatarUrl) return { uri: avatarUrl };
    return ICONS.PROFILE_PLACEHOLDER;
  }, [item?.user_details?.profile_image, mediaBaseUrl, config]);

  const avatarImageSource = useMemo(
    () =>
      avatarSource?.uri ? { uri: avatarSource.uri, cache: 'immutable' } : null,
    [avatarSource?.uri],
  );

  const postMedias = Array.isArray(item?.post_medias)
    ? item.post_medias
    : Array.isArray(item?.medias)
    ? item.medias
    : [];
  const firstMedia = postMedias.length > 0 ? postMedias[0] : null;
  const thumbnailImage = firstMedia?.thumbnail_image;
  const mediaFile = firstMedia?.media;
  const extraMediaCount = postMedias.length > 1 ? postMedias.length - 1 : 0;

  useEffect(() => {
    setThumbFailed(false);
  }, [firstMedia, thumbnailImage, mediaFile]);

  const thumbnailUri = useMemo(() => {
    if (!firstMedia) return null;
    if (thumbnailImage && !thumbFailed) {
      return resolveMediaUri(thumbnailImage, mediaBaseUrl, config, 'thumbnail');
    }
    return resolveMediaUri(mediaFile, mediaBaseUrl, config, 'post_media');
  }, [
    firstMedia,
    thumbnailImage,
    mediaFile,
    mediaBaseUrl,
    config,
    thumbFailed,
  ]);

  const thumbSource = useMemo(
    () => (thumbnailUri ? { uri: thumbnailUri, cache: 'immutable' } : null),
    [thumbnailUri],
  );

  const isHelpfulActive = Boolean(item?.is_liked);
  const showShareAction = !isPinnedPost;
  const helpfulLabel = formatCountLabel(
    t(i18nKeys.LABELS.HELPFUL, item.total_likes),
  );
  const commentLabel = formatCountLabel(t(i18nKeys.LABELS.COMMENT));

  /* ----------------------------------------------------------------
  INTERACTION HANDLERS
  -------------------------------------------------------------------*/

  const handleMediaPress = useCallback(() => {
    onMediaPress?.(item, firstMedia);
  }, [firstMedia, item, onMediaPress]);

  const handleThumbError = useCallback(e => {
    if (__DEV__) {
      console.log('PostCard image load error:', e.nativeEvent?.error);
    }
    setThumbFailed(true);
  }, []);

  const handleAvatarError = useCallback(() => {
    if (avatarSource?.uri) setFailedAvatarUri(avatarSource.uri);
  }, [avatarSource]);

  const handleHelpfulPress = useCallback(() => {
    onHelpfulPress?.(item);
  }, [item, onHelpfulPress]);

  const handleCommentPress = useCallback(() => {
    onCommentPress?.(item);
  }, [item, onCommentPress]);

  const handleSharePress = useCallback(() => {
    onSharePress?.(item);
  }, [item, onSharePress]);

  const handleMorePress = useCallback(() => {
    onMorePress?.(item);
  }, [item, onMorePress]);

  const handleCardPress = useCallback(() => {
    onPress?.(item);
  }, [item, onPress]);

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={handleCardPress}
      disabled={!onPress}
    >
      <View style={styles.topRow}>
        <View style={styles.authorLeft}>
          {avatarImageSource && failedAvatarUri !== avatarSource.uri ? (
            <FastImage
              source={avatarImageSource}
              objectFit="cover"
              style={styles.avatar}
              onError={handleAvatarError}
            />
          ) : (
            <Image
              source={
                avatarSource?.uri ? ICONS.PROFILE_PLACEHOLDER : avatarSource
              }
              resizeMode="cover"
              style={styles.avatar}
            />
          )}

          <View style={styles.authorMeta}>
            <View style={styles.nameBadgeRow}>
              <Text
                style={styles.authorName}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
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
                {t(i18nKeys.TEXTS.PINNED)}
              </Text>
            ) : (
              <Text style={styles.subMetaText} numberOfLines={1}>
                {districtLabel} | {timeAgo}
                {isDeal && Number(item?.is_expired) === 1 ? (
                  <Text style={styles.expiredText}> | Expired</Text>
                ) : null}
              </Text>
            )}
          </View>
        </View>

        {thumbSource ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleMediaPress}
            style={styles.thumbWrapper}
          >
            <FastImage
              source={thumbSource}
              objectFit="cover"
              style={styles.thumbImage}
              onError={handleThumbError}
            />
            {extraMediaCount > 0 ? (
              <View style={[styles.moreMediaOverlay, StyleSheet.absoluteFill]}>
                <Text style={styles.moreMediaText}>+{extraMediaCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {rawText || (isDeal && item?.title) ? (
        <View style={styles.bodyContainer} onLayout={handleBodyLayout}>
          {isDeal && item?.title ? (
            <Text style={styles.dealTitle} numberOfLines={2}>
              {item.title}
            </Text>
          ) : null}
          {isMeasuring ? (
            <View
              pointerEvents="none"
              style={styles.measureWrap}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <Text style={styles.bodyText} onTextLayout={handleMeasureLayout}>
                {rawText}
              </Text>
            </View>
          ) : null}

          {rawText ? (
            <Text
              style={styles.bodyText}
              numberOfLines={
                isExpanded
                  ? undefined
                  : showMore
                  ? MAX_BODY_LINES + 1
                  : MAX_BODY_LINES
              }
              onTextLayout={showMore ? handleVisibleLayout : undefined}
              onPress={showMore && !isExpanded ? handleToggleExpand : undefined}
              suppressHighlighting
            >
              {showMore && !isExpanded ? collapsedText : rawText}
              {showMore ? (
                <Text style={styles.readMoreText} onPress={handleToggleExpand}>
                  {isExpanded
                    ? ` ${t(i18nKeys.LABELS.LESS)}`
                    : ` ${t(i18nKeys.LABELS.MORE)}`}
                </Text>
              ) : null}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.divider} />

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={1}
          onPress={handleHelpfulPress}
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

        {onCommentPress && (
          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.75}
            onPress={handleCommentPress}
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
        )}

        {showShareAction ? (
          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.75}
            onPress={handleSharePress}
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
          onPress={handleMorePress}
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
    </TouchableOpacity>
  );
};

export default React.memo(PostCard);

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
    //flexWrap: 'wrap',
    gap: METRICS.ms(6),
  },
  authorName: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    flexShrink: 1,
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
  expiredText: {
    color: COLORS.RED,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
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
  },
  dealTitle: {
    marginBottom: METRICS.ms(6),
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    lineHeight: METRICS.ms(20),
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
  bodyContainer: {
    marginTop: METRICS.ms(10),
  },
  readMoreBtn: {
    alignSelf: 'flex-start',
    marginTop: METRICS.ms(4),
  },
  readMoreText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  measureWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
  },
});
