import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  Image,
} from 'react-native';
import React from 'react';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';

const SuccessModal = ({ visible, dismissOnBackdrop = false, onClose }) => {
  const handleBackdropPress = () => {
    if (dismissOnBackdrop) {
      onClose?.();
    }
  };
  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent={Platform.OS === 'android'}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={handleBackdropPress}
        />

        <View style={styles.card}>
          <View style={styles.badgeCircle}>
            <Image
              source={ICONS.BUSINESS_CREATED}
              resizeMode="cover"
              style={styles.badgeIcon}
            />
          </View>

          <Text style={styles.title}>{t(i18nKeys.TEXTS.CONGRATS)}</Text>

          <Text style={styles.message}>{t(i18nKeys.TEXTS.SUCCESS_MSG)}</Text>

          <View style={styles.divider} />

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onClose}
            hitSlop={styles.hitSlop}
            style={styles.actionButton}
          >
            <Text style={styles.actionText}>{t(i18nKeys.BUTTONS.OKAY)}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default SuccessModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.MODAL_OVERLAY,
    paddingHorizontal: METRICS.ms(28),
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(20),
    paddingTop: METRICS.ms(28),
    paddingBottom: METRICS.ms(14),
    alignItems: 'center',
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 10,
  },
  badgeCircle: {
    width: METRICS.s(100),
    height: METRICS.s(100),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(20),
  },
  badgeIcon: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    paddingHorizontal: METRICS.ms(20),
  },
  message: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    lineHeight: METRICS.ms(22),
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(22),
    paddingHorizontal: METRICS.ms(20),
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: COLORS.BORDER,
    opacity: 0.6,
  },
  actionButton: {
    width: '100%',
    paddingTop: METRICS.ms(14),
    paddingBottom: METRICS.ms(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.GREEN,
    letterSpacing: 0.4,
  },
  hitSlop: {
    top: 6,
    bottom: 6,
    left: 12,
    right: 12,
  },
});
