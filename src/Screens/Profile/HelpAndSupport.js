import {
  Alert,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { goBack } from '../../Helpers';
import { ICONS, IMAGES } from '../../Config';
import { i18nKeys } from '../../i18n/locales/keys';
import { useTranslation } from 'react-i18next';

const SUPPORT_PHONE = '+11234567890';
const SUPPORT_EMAIL = 'support@localloop.com';

const HelpAndSupport = () => {
  const { t } = useTranslation();

  const canOpenLink = async (url, msg) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Unavailable', msg);
        return;
      }
      await Linking.openURL(url);
    } catch (error) {
      console.log('Failed to open URL:', url, error);
      Alert.alert('Something went wrong', msg);
      return;
    }
  };

  const handleCall = () => {
    canOpenLink(
      `tel:${SUPPORT_PHONE}`,
      `Calling isn't available on this device. Our number is ${SUPPORT_PHONE}.`,
    );
  };
  const handleEmail = () => {
    const subject = encodeURIComponent('Support request');
    const body = encodeURIComponent('Hi LocalLoop team,\n\n');
    canOpenLink(
      `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`,
      `No email app found. You can reach us at ${SUPPORT_EMAIL}.`,
    );
  };
  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.8}
          onPress={goBack}
        >
          <Image
            source={ICONS.BACK_BLACK}
            resizeMode="contain"
            style={styles.backIcon}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {t(i18nKeys.HEADERS.HELP_SUPPORT)}
        </Text>
        <View style={{ width: METRICS.s(16) }} />
      </View>

      <View style={styles.scrollContent}>
        <View style={styles.illustrationContainer}>
          <Image
            source={IMAGES.SUPPORT_PLACEHOLDER}
            resizeMode="contain"
            style={styles.illustrationImage}
          />
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.greetingTitle}>{t(i18nKeys.TEXTS.GREETING)}</Text>
          <Text style={styles.subtitleText}>
            {t(i18nKeys.TEXTS.GREETING_SUB)}{' '}
            <Text style={styles.boldBrand}>{t(i18nKeys.TEXTS.BRAND)}</Text>?
            {'\n'}
            {t(i18nKeys.TEXTS.GREETING_SUB2)}
          </Text>

          <Text style={styles.bodyText}>{t(i18nKeys.TEXTS.BODY)}</Text>
        </View>

        <View style={styles.cardsContainer}>
          <TouchableOpacity
            style={styles.contactCard}
            activeOpacity={0.8}
            onPress={handleCall}
          >
            <View style={styles.cardLeftContent}>
              <View style={styles.iconCircle}>
                <Image
                  source={ICONS.CALL_SUPPORT}
                  resizeMode="contain"
                  style={styles.actionIcon}
                />
              </View>
              <Text style={styles.cardLabel}>
                {t(i18nKeys.BUTTONS.CONTACT_US)}
              </Text>
            </View>
            <Text style={styles.cardValue}>+1 1234567890</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactCard}
            activeOpacity={0.8}
            onPress={handleEmail}
          >
            <View style={styles.cardLeftContent}>
              <View style={styles.iconCircle}>
                <Image
                  source={ICONS.EMAIL_SUPPORT}
                  resizeMode="contain"
                  style={styles.actionIcon}
                />
              </View>
              <Text style={styles.cardLabel}>
                {t(i18nKeys.BUTTONS.EMAIL_US)}
              </Text>
            </View>
            <Text style={styles.cardValue}>support@localoop.com</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default HelpAndSupport;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(20),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: METRICS.ms(10),
    marginBottom: METRICS.ms(10),
  },
  backButton: {
    width: METRICS.s(25),
    height: METRICS.s(25),
    justifyContent: 'center',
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
  scrollContent: {
    alignItems: 'center',
    marginTop: METRICS.s(20),
  },
  illustrationContainer: {
    width: '100%',
    height: METRICS.s(190),
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: METRICS.ms(20),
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
    fontSize: Typography.fontSizes.fs16 || 16,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK || '#0F172A',
    marginBottom: METRICS.ms(8),
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: Typography.fontSizes.fs13 || 13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK || '#334155',
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    marginBottom: METRICS.ms(14),
  },
  boldBrand: {
    fontFamily: Typography.fontFamily.Primary.Bold,
  },
  bodyText: {
    fontSize: Typography.fontSizes.fs12 || 12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED || '#64748B',
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  cardsContainer: {
    width: '100%',
    marginTop: METRICS.ms(10),
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    paddingVertical: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(16),
    marginBottom: METRICS.ms(12),
    // Card styling matching your profile card specs
    borderWidth: 1,
    borderColor: '#EEF2FF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#D6E0FF',
    shadowColor: COLORS.PRIMARY || '#2B59FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: METRICS.s(35),
    height: METRICS.s(35),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: METRICS.ms(12),
  },
  actionIcon: {
    width: '100%',
    height: '100%',
  },
  cardLabel: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
  cardValue: {
    fontSize: Typography.fontSizes.fs13 || 13,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.PRIMARY,
  },
});
