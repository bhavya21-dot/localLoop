import { t } from 'i18next';
import { StyleSheet, Text, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { i18nKeys } from '../../../i18n/locales/keys';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { ICONS } from '../../../Config';
import { AdaptiveScrollView, TitleHeader } from '../../../Components/Common';
import { useSelector } from 'react-redux';
import { useState } from 'react';

const Notifications = () => {
  const { notificationRes } = useSelector(state => state.profile);

  const [notificationData, setNotificationData] = useState([]);
  return (
    <SafeAreaView style={styles.safeContainer}>
      <AdaptiveScrollView>
        <TitleHeader title={t(i18nKeys.LABELS.NOTIFICATIONS)} />
        <View style={styles.scrollContent}>
          {notificationData.length < 1 ? (
            <>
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
            </>
          ) : null}
        </View>
      </AdaptiveScrollView>
    </SafeAreaView>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
  },
  scrollContent: {
    alignItems: 'center',
    marginTop: METRICS.s(20),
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
});
