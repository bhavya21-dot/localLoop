import { t } from 'i18next';
import {
  StyleSheet,
  Text,
  View,
  Image,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { i18nKeys } from '../../../i18n/locales/keys';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS } from '../../../Config';
import { TitleHeader } from '../../../Components/Common';
import { useEffect, useCallback, useMemo } from 'react';
import { ToastMessage, navigate } from '../../../Helpers';
import { NotificationItem } from '../../../Components/RenderItems';
import {
  useGetNotificationsQuery,
  useReadNotificationsMutation,
} from '../../../Redux/APIs';

const EmptyState = () => (
  <View style={styles.scrollContent}>
    <View style={styles.illustrationContainer}>
      <Image
        source={ICONS.NOTIFICATION_PLACEHOLDER}
        resizeMode="contain"
        style={styles.illustrationImage}
      />
    </View>
    <View style={styles.textContainer}>
      <Text style={styles.greetingTitle}>
        {t(i18nKeys.TEXTS.NO_NOTIFICATION)}
      </Text>
    </View>
  </View>
);

const keyExtractor = item => String(item.id);

const Notifications = () => {
  const {
    data: notificationData,
    isFetching,
    isError,
    refetch,
  } = useGetNotificationsQuery();

  const [readNotification, { isLoading: isMarkingRead }] =
    useReadNotificationsMutation();

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const notifications = useMemo(() => {
    if (!notificationData) return [];
    if (Array.isArray(notificationData)) return notificationData;
    return (
      notificationData?.list ??
      notificationData?.response?.list ??
      notificationData?.data?.list ??
      []
    );
  }, [notificationData]);

  const unreadIds = useMemo(
    () => notifications.filter(n => Number(n.is_read) === 0).map(n => n.id),
    [notifications],
  );

  const disabledButton = unreadIds.length === 0 || isMarkingRead;

  useEffect(() => {
    if (isError) {
      ToastMessage.error(t(i18nKeys.TOAST.NOTIFICATION_FAILED), 3000);
    }
  }, [isError]);

  const handleMarkAllRead = useCallback(async () => {
    if (unreadIds.length === 0 || isMarkingRead) return;
    try {
      await readNotification(unreadIds).unwrap();
    } catch {
      ToastMessage.error(t(i18nKeys.TOAST.NOTIFICATION_FAILED), 3000);
    }
  }, [isMarkingRead, readNotification, unreadIds]);

  const handleNotificationPress = useCallback(
    notification => {
      if (!notification) return;

      if (Number(notification.is_read) === 0) {
        readNotification([notification.id])
          .unwrap()
          .catch(() => {});
      }

      if (notification.business_deal_id != null) {
        navigate(CONST.SCREENS.BUSINESS.DEAL_DETAILS, {
          business_deal_id: notification.business_deal_id,
          page: 1,
          deal: notification.business_deal ?? null,
        });
      } else if (notification.post_id != null) {
        navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
          id: notification.post_id ?? null,
          comment_id: notification.comment_id ?? null,
        });
      }
    },
    [readNotification],
  );

  const renderItem = useCallback(
    ({ item, index }) => (
      <NotificationItem
        item={item}
        onPress={handleNotificationPress}
        showDivider={index < notifications.length - 1}
      />
    ),
    [handleNotificationPress, notifications.length],
  );

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.titleContainer}>
        <TitleHeader title={t(i18nKeys.LABELS.NOTIFICATIONS)} />
      </View>
      {notifications.length > 0 && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={handleMarkAllRead}
            activeOpacity={0.75}
            hitSlop={styles.hitSlop}
            disabled={disabledButton}
            style={disabledButton && { opacity: 0.65 }}
          >
            <Text style={styles.markAllText}>
              {t(i18nKeys.BUTTONS.MARK_AS_READ)}
            </Text>
          </TouchableOpacity>
        </View>
      )}
      <FlatList
        data={notifications}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={EmptyState}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && notifications.length > 0}
            onRefresh={handleRefresh}
            tintColor={COLORS.PRIMARY}
            colors={[COLORS.PRIMARY]}
          />
        }
      />
    </SafeAreaView>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(20),
  },
  titleContainer: {
    paddingHorizontal: METRICS.ms(4),
  },
  scrollContent: {
    alignItems: 'center',
    marginTop: METRICS.s(20),
  },
  listContent: {
    flexGrow: 1,
  },
  illustrationContainer: {
    width: '100%',
    height: METRICS.s(190),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: METRICS.s(120),
    marginBottom: METRICS.ms(20),
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(10),
    marginBottom: METRICS.ms(20),
  },
  greetingTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(8),
    textAlign: 'center',
  },
  actionRow: {
    height: METRICS.ms(28),
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: METRICS.ms(4),
  },
  markAllText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
