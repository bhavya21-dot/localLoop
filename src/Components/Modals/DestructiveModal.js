import {
  StyleSheet,
  Text,
  View,
  Modal,
  Image,
  TouchableOpacity,
} from 'react-native';
import React from 'react';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import ModalToastHost from '../Common/ModalToastHost';

const DestructiveModal = ({
  visible,
  icon,
  title,
  cancelText = 'CANCEL',
  actionText,
  onCancel,
  onAction,
  isDestructive = true,
}) => {
  return (
    <>
      <Modal
        transparent={true}
        visible={visible}
        animationType="fade"
        onRequestClose={onCancel}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={onCancel}
          activeOpacity={1}
        >
          <View style={styles.modalContainer}>
            <View style={styles.iconCircle}>
              {icon && (
                <Image
                  source={icon}
                  resizeMode="contain"
                  style={styles.iconImage}
                />
              )}
            </View>
            <Text style={styles.titleText}>{title}</Text>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.button}
                onPress={onCancel}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>{cancelText}</Text>
              </TouchableOpacity>

              <View style={styles.verticalDivider} />

              <TouchableOpacity
                style={styles.button}
                onPress={onAction}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.actionButtonText,
                    isDestructive && styles.destructiveText,
                  ]}
                >
                  {actionText}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
        {visible ? <ModalToastHost /> : null}
      </Modal>
    </>
  );
};

export default DestructiveModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.MODAL_OVERLAY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(24),
  },
  modalContainer: {
    width: METRICS.screenWidth * 0.85,
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(24),
    paddingTop: METRICS.ms(28),
    alignItems: 'center',
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  iconCircle: {
    width: METRICS.s(70),
    height: METRICS.s(70),
    borderRadius: METRICS.s(35),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(20),
    shadowColor: COLORS.RED,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  iconImage: {
    width: '100%',
    height: '100%',
  },
  titleText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    textAlign: 'center',
    paddingHorizontal: METRICS.ms(24),
    marginBottom: METRICS.ms(24),
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: COLORS.BORDER,
  },
  button: {
    flex: 1,
    paddingVertical: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_MUTED,
    letterSpacing: 0.5,
  },
  verticalDivider: {
    marginVertical: METRICS.ms(10),
    width: 1,
    backgroundColor: COLORS.BORDER,
  },
  actionButtonText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  destructiveText: {
    color: COLORS.RED,
  },
});
