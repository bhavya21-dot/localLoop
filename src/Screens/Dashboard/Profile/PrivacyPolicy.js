import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { goBack } from '../../../Helpers';
import { ICONS } from '../../../Config';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../../i18n/locales/keys';

const PrivacyPolicy = () => {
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
          {t(i18nKeys.TEXTS.PRIVACY_POLICY)}
        </Text>
        <View />
      </View>
    </SafeAreaView>
  );
};

export default PrivacyPolicy;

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
});
