import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useCallback, useMemo } from 'react';
import { Typography, METRICS, COLORS } from '../../Config/AppStyling';
import { ICONS, IMAGES } from '../../Config';
import { formatNotificationDateTime } from '../../Helpers';

const NotificationItem = ({ item, onPress, showDivider = true }) => {
  const isUnread = Number(item?.is_read) === 0;
  const titleText = item?.notification_text?.trim() || 'New Notification';

  const formattedTimestamp = useMemo(
    () => formatNotificationDateTime(item?.created_at),
    [item?.created_at],
  );

  const handlePress = useCallback(() => {
    onPress?.(item);
  }, [item, onPress]);

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={handlePress}
      disabled={!onPress}
      style={[
        styles.container,
        isUnread && styles.unreadContainer,
        showDivider && styles.bottomDivider,
      ]}
    >
      <ImageBackground
        source={IMAGES.NOTIFICATION_BG}
        style={styles.iconContainer}
      >
        <Image
          source={ICONS.BELL}
          resizeMode="contain"
          style={styles.bellIcon}
        />
        {isUnread ? <View style={styles.unreadDot} /> : null}
      </ImageBackground>

      <View style={styles.contentColumn}>
        <Text
          style={[
            styles.notificationText,
            isUnread && styles.unreadNotificationText,
          ]}
          numberOfLines={2}
        >
          {titleText}
        </Text>

        {formattedTimestamp ? (
          <Text style={styles.timestampText} numberOfLines={1}>
            {formattedTimestamp}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

export default React.memo(NotificationItem);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: METRICS.ms(16),
    gap: METRICS.ms(14),
  },
  bottomDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
  },
  iconContainer: {
    width: METRICS.s(54),
    height: METRICS.s(54),
    borderRadius: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: {
    width: METRICS.s(24),
    height: METRICS.s(24),
  },
  unreadDot: {
    position: 'absolute',
    top: METRICS.s(2),
    right: METRICS.s(2),
    width: METRICS.s(10),
    height: METRICS.s(10),
    borderRadius: METRICS.s(5),
    backgroundColor: COLORS.PRIMARY,
    borderWidth: 1.5,
    borderColor: COLORS.WHITE,
  },
  contentColumn: {
    flex: 1,
    justifyContent: 'center',
    gap: METRICS.ms(6),
  },
  notificationText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(22),
  },
  unreadNotificationText: {
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  timestampText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
});
