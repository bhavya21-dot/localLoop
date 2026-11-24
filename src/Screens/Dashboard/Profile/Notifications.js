import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { i18nKeys } from '../../../i18n/locales/keys';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { goBack } from '../../../Helpers';
import { ICONS } from '../../../Config';

const Notifications = () => {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={goBack}
          activeOpacity={0.8}
        >
          <Image
            source={ICONS.BACK_BLACK}
            resizeMode="contain"
            style={styles.backIcon}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {t(i18nKeys.LABELS.NOTIFICATIONS)}
        </Text>
        <View />
      </View>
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
    </SafeAreaView>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: METRICS.ms(10),
  },
  backButton: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    justifyContent: 'center',
    marginLeft: METRICS.ms(-6),
  },
  backIcon: {
    width: '100%',
    height: '100%',
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  headerSpacer: {
    width: METRICS.s(24),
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
