import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { goBack } from '../../Helpers';
import { ICONS } from '../../Config';

const TitleHeader = ({ title }) => {
  return (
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
      <Text style={styles.headerTitle}>{title}</Text>
      <View />
    </View>
  );
};

export default TitleHeader;

const styles = StyleSheet.create({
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
