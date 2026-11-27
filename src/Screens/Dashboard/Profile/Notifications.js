import { t } from 'i18next';
import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { i18nKeys } from '../../../i18n/locales/keys';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { ICONS } from '../../../Config';
import { TitleHeader } from '../../../Components/Common';

const Notifications = () => {
  return (
    <SafeAreaView style={styles.safeContainer}>
      <TitleHeader title={t(i18nKeys.LABELS.NOTIFICATIONS)} />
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
});
