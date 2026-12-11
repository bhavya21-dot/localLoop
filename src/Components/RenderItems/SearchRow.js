import React, { useMemo } from 'react';
import { TouchableOpacity, View, Text, Image, StyleSheet } from 'react-native';
import { ICONS } from '../../Config';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { resolveMediaUri, formatTimeLabel } from '../../Helpers';

export const SearchRow = React.memo(function SearchRow({
  item,
  mediaBaseUrl,
  config,
  onPress,
}) {
  const title = item?.user_details?.full_name || 'User';
  const subtitle = item?.post_text || '';
  const timeLabel = formatTimeLabel(item?.created_at);

  const rowImageSource = useMemo(() => {
    const firstMedia = Array.isArray(item?.post_medias)
      ? item.post_medias[0]
      : null;
    const mediaThumb = firstMedia
      ? resolveMediaUri(
          firstMedia.thumbnail_image || firstMedia.media,
          mediaBaseUrl,
          config,
          firstMedia.thumbnail_image ? 'thumbnail' : 'post_media',
        )
      : null;
    if (mediaThumb) return { uri: mediaThumb };
    const avatarUri = resolveMediaUri(
      item?.user_details?.profile_image,
      mediaBaseUrl,
      config,
      'profile_image',
    );
    return avatarUri ? { uri: avatarUri } : ICONS.PROFILE_SELECTED;
  }, [item, mediaBaseUrl, config]);

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={styles.resultRow}
      onPress={() => onPress(item)}
    >
      <Image
        source={rowImageSource}
        resizeMode="cover"
        style={styles.rowAvatar}
      />
      <View style={styles.rowContent}>
        <View style={styles.rowTopLine}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {title}
          </Text>
          {timeLabel ? (
            <Text style={styles.rowTime} numberOfLines={1}>
              {timeLabel}
            </Text>
          ) : null}
        </View>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: METRICS.ms(12),
    gap: METRICS.ms(12),
  },
  rowAvatar: {
    width: METRICS.s(46),
    height: METRICS.s(46),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  rowContent: {
    flex: 1,
  },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: METRICS.ms(8),
  },
  rowTitle: {
    flex: 1,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  rowTime: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
  },
  rowSubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.ms(3),
  },
});
