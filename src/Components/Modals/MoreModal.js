import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ImageBackground,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import ModalToastHost from '../Common/ModalToastHost';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';

const MoreModal = ({
  visible,
  post,
  onClose,
  onChatPress,
  onReportPress,
  onDeletePress,
  isUser,
}) => {
  const insets = useSafeAreaInsets();

  const handleChat = () => {
    onClose?.();
    onChatPress?.(post);
  };

  const handleReport = () => {
    onClose?.();
    onReportPress?.(post);
  };

  const handleDelete = () => {
    onClose?.();
    onDeletePress?.(post);
  };

  return (
    <>
      <Modal
        visible={Boolean(visible)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

          <View
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(insets.bottom, METRICS.ms(18)) },
            ]}
          >
            <View style={styles.closeRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onClose}
                hitSlop={styles.hitSlop}
              >
                <Image source={ICONS.REPORT_CLOSE} resizeMode="contain" />
              </TouchableOpacity>
            </View>

            {isUser ? (
              <View style={styles.deleteView}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleDelete}
                  style={styles.optionRow}
                >
                  <View style={styles.optionLeft}>
                    <Image
                      source={ICONS.DELETE_POST}
                      resizeMode="contain"
                      style={styles.optionIcon}
                    />
                    <Text style={[styles.optionLabel, { color: COLORS.RED }]}>
                      {t(i18nKeys.BUTTONS.DELETE)}
                    </Text>
                  </View>
                  <Image
                    source={ICONS.RIGHT_ARROW}
                    resizeMode="cover"
                    style={styles.rightArrow}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleChat}
                  style={styles.optionRow}
                >
                  <View style={styles.optionLeft}>
                    <Image
                      source={ICONS.MODAL_CHAT}
                      resizeMode="contain"
                      style={styles.optionIcon}
                    />

                    <Text style={styles.optionLabel}>
                      {t(i18nKeys.TABS.CHAT)}
                    </Text>
                  </View>
                  <Image source={ICONS.RIGHT_ARROW} resizeMode="cover" />
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleReport}
                  style={styles.optionRow}
                >
                  <View style={styles.optionLeft}>
                    <Image
                      source={ICONS.MODAL_REPORT}
                      resizeMode="contain"
                      style={styles.optionIcon}
                    />

                    <Text style={styles.optionLabel}>
                      {t(i18nKeys.LABELS.REPORT)}
                    </Text>
                  </View>
                  <Image source={ICONS.RIGHT_ARROW} resizeMode="cover" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        {visible ? <ModalToastHost /> : null}
      </Modal>
    </>
  );
};

export default MoreModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  sheetContainer: {
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(22),
    borderTopRightRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(20),
  },
  closeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: METRICS.ms(4),
  },
  closeCircle: {
    width: METRICS.s(26),
    height: METRICS.s(26),
    borderRadius: 999,
    backgroundColor: COLORS.BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    width: METRICS.s(11),
    height: METRICS.s(11),
    tintColor: COLORS.TEXT_DARK,
  },
  closeFallbackText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: METRICS.ms(15),
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(14),
  },
  optionIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  optionLabel: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    textTransform: 'capitalize',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
  },
  deleteView: {
    marginBottom: METRICS.ms(20),
    marginTop: METRICS.ms(-10),
  },
  rightArrow: {
    marginTop: 0,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
