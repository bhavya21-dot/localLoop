import React, { useRef } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from '../Common/ModalToastHost';

const ImagePickerModal = ({
  visible,
  onClose,
  onCameraPress,
  onCameraVideoPress,
  onGalleryPress,
}) => {
  const pendingAction = useRef(null);

  const runPending = () => {
    const action = pendingAction.current;
    pendingAction.current = null;
    action?.();
  };

  const runAfterClose = action => {
    pendingAction.current = action;
    onClose();
    if (Platform.OS !== 'ios') {
      setTimeout(runPending, 300);
    }
  };

  return (
    <>
      <Modal
        transparent={true}
        visible={visible}
        animationType="fade"
        onRequestClose={onClose}
        onDismiss={runPending}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={onClose}
        >
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              {t(i18nKeys.MODALS.CHOOSE_PHOTO)}
            </Text>

            <TouchableOpacity
              style={styles.optionButton}
              activeOpacity={0.8}
              onPress={() => runAfterClose(onCameraPress)}
            >
              <Text style={styles.optionText}>
                {t(i18nKeys.MODALS.TAKE_PHOTO)}
              </Text>
            </TouchableOpacity>

            {onCameraVideoPress && (
              <TouchableOpacity
                style={styles.optionButton}
                activeOpacity={0.8}
                onPress={() => runAfterClose(onCameraVideoPress)}
              >
                <Text style={styles.optionText}>Record video</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.optionButton}
              activeOpacity={0.8}
              onPress={() => runAfterClose(onGalleryPress)}
            >
              <Text style={styles.optionText}>
                {t(i18nKeys.MODALS.TAKE_GALLERY)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionButton, styles.cancelButton]}
              activeOpacity={0.8}
              onPress={onClose}
            >
              <Text style={[styles.optionText, styles.cancelText]}>
                {t(i18nKeys.BUTTONS.CANCEL)}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
        {visible ? <ModalToastHost /> : null}
      </Modal>
    </>
  );
};

export default ImagePickerModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.MODAL_OVERLAY,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(24),
  },
  modalContainer: {
    width: '100%',
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    paddingVertical: METRICS.ms(20),
    paddingHorizontal: METRICS.ms(20),
    alignItems: 'center',
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(16),
  },
  optionButton: {
    width: '100%',
    paddingVertical: METRICS.ms(14),
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BOTTOM_BORDER,
  },
  optionText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    textTransform: 'uppercase',
  },
  cancelButton: {
    borderBottomWidth: 0,
    marginTop: METRICS.ms(8),
  },
  cancelText: {
    color: COLORS.RED,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
