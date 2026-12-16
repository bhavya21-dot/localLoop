import {
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import { ToastMessage } from '../../../Helpers';
import { ICONS, IMAGES } from '../../../Config';
import { i18nKeys } from '../../../i18n/locales/keys';
import { t } from 'i18next';
import { AdaptiveScrollView, TitleHeader } from '../../../Components/Common';

const HelpAndSupport = () => {
  const canOpenLink = async (url, msg) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        ToastMessage.error(msg, 2500);
        return;
      }
      await Linking.openURL(url);
    } catch (error) {
      console.log('Failed to open URL:', url, error);
      ToastMessage.error(msg, 2500);
      return;
    }
  };

  const handleCall = () => {
    canOpenLink(
      `tel:${t(i18nKeys.TEXTS.SUPPORT_PHONE)}`,
      `Calling isn't available on this device. Our number is ${t(
        i18nKeys.TEXTS.SUPPORT_PHONE,
      )}.`,
    );
  };
  const handleEmail = () => {
    const subject = encodeURIComponent('Support request');
    const body = encodeURIComponent('Hi LocalLoop team,\n\n');
    canOpenLink(
      `mailto:${t(
        i18nKeys.TEXTS.SUPPORT_EMAIL,
      )}?subject=${subject}&body=${body}`,
      `No email app found. You can reach us at ${t(
        i18nKeys.TEXTS.SUPPORT_EMAIL,
      )}.`,
    );
  };
  return (
    <SafeAreaView style={styles.safeContainer}>
      <AdaptiveScrollView>
        <TitleHeader title={t(i18nKeys.HEADERS.HELP_SUPPORT)} />
        <View style={styles.scrollContent}>
          <View style={styles.illustrationContainer}>
            <Image
              source={IMAGES.SUPPORT_PLACEHOLDER}
              resizeMode="contain"
              style={styles.illustrationImage}
            />
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.greetingTitle}>
              {t(i18nKeys.TEXTS.GREETING)}
            </Text>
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
              <Text style={styles.cardValue}>
                {t(i18nKeys.TEXTS.SUPPORT_PHONE)}
              </Text>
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
              <Text style={styles.cardValue}>
                {t(i18nKeys.TEXTS.SUPPORT_EMAIL)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </AdaptiveScrollView>
    </SafeAreaView>
  );
};

export default HelpAndSupport;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(20),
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
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(8),
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    marginBottom: METRICS.ms(14),
  },
  boldBrand: {
    fontFamily: Typography.fontFamily.Primary.Bold,
  },
  bodyText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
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

    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.BOTTOM_BORDER,
    shadowColor: COLORS.PRIMARY,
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
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.PRIMARY_LIGHT,
  },
});
