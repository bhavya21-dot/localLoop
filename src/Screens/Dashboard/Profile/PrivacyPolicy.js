import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS } from '../../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { AdaptiveScrollView, TitleHeader } from '../../../Components/Common';

const PrivacyPolicy = () => {
  return (
    <SafeAreaView style={styles.safeContainer}>
      <AdaptiveScrollView>
        <TitleHeader title={t(i18nKeys.TEXTS.PRIVACY_POLICY)} />
      </AdaptiveScrollView>
    </SafeAreaView>
  );
};

export default PrivacyPolicy;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
  },
});
