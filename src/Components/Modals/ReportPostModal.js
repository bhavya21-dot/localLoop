import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from '../Common/ModalToastHost';

const DEFAULT_REPORT_OPTIONS = [
  { id: 1, label: 'Spam or irrelevant content' },
  { id: 2, label: 'Harassment or inappropriate behavior' },
  { id: 3, label: 'Misleading information' },
  { id: 4, label: 'Other' },
];

const ReportPostModal = ({
  visible,
  post,
  options = DEFAULT_REPORT_OPTIONS,
  isSubmitting = false,
  onClose,
  onSubmit,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedOptionId, setSelectedOptionId] = useState(options[0]?.id ?? 1);
  const [otherReport, setOtherReport] = useState('');

  useEffect(() => {
    if (visible) {
      setSelectedOptionId(options[0]?.id ?? 1);
      setOtherReport('');
    }
  }, [visible, options]);

  const handleConfirm = () => {
    if (!post?.id || isSubmitting) return;
    onSubmit?.({
      post_id: Number.isNaN(Number(post.id)) ? post.id : Number(post.id),
      report_option_id: Number(selectedOptionId),
      other_report: otherReport.trim(),
    });
  };

  return (
    <>
      <Modal
        visible={Boolean(visible)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

          <View
            style={[
              styles.reportSheet,
              { paddingBottom: Math.max(insets.bottom, METRICS.ms(18)) },
            ]}
          >
            <View style={styles.reportHeader}>
              <Text style={styles.reportTitle}>
                {t(i18nKeys.HEADERS.REPORT_POST)}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.closeCircle}
              >
                <Text style={styles.closeFallbackText}>✕</Text>
              </TouchableOpacity>
            </View>

            {options.map(opt => {
              const isSelected = Number(selectedOptionId) === Number(opt.id);
              return (
                <TouchableOpacity
                  key={String(opt.id)}
                  activeOpacity={0.75}
                  onPress={() => setSelectedOptionId(opt.id)}
                  style={[
                    styles.reportOptionRow,
                    isSelected && styles.reportOptionRowActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.reportOptionText,
                      isSelected && styles.reportOptionTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Image
                    source={isSelected ? ICONS.RADIO_ON : ICONS.RADIO_OFF}
                    resizeMode="contain"
                    style={styles.radioIndicator}
                  />
                </TouchableOpacity>
              );
            })}

            <TextInput
              value={otherReport}
              onChangeText={setOtherReport}
              placeholder={t(i18nKeys.PLACEHOLDERS.REPORT_DETAILS)}
              placeholderTextColor={COLORS.TEXT_SECONDARY}
              style={styles.reportInput}
              multiline={true}
              maxLength={300}
            />

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleConfirm}
              disabled={isSubmitting}
              style={[
                styles.reportSubmitBtn,
                isSubmitting && styles.reportSubmitBtnDisabled,
              ]}
            >
              <Text style={styles.reportSubmitText}>
                {isSubmitting
                  ? t(i18nKeys.BUTTONS.SUBMITTING)
                  : t(i18nKeys.BUTTONS.SUBMIT_REPORT)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        {visible ? <ModalToastHost /> : null}
      </Modal>
    </>
  );
};

export default ReportPostModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  closeCircle: {
    width: METRICS.s(26),
    height: METRICS.s(26),
    borderRadius: 999,
    backgroundColor: COLORS.BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFallbackText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  reportSheet: {
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(22),
    borderTopRightRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(16),
    paddingHorizontal: METRICS.ms(20),
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: METRICS.ms(12),
  },
  reportTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  reportOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(12),
    borderRadius: METRICS.ms(10),
    marginBottom: METRICS.ms(6),
    backgroundColor: COLORS.LIGHT_BLUE_10,
  },
  reportOptionRowActive: {
    borderWidth: 1,
    borderColor: COLORS.PRIMARY,
  },
  reportOptionText: {
    flex: 1,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
  reportOptionTextActive: {
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  radioIndicator: {
    tintColor: COLORS.PRIMARY,
    width: METRICS.ms(20),
    height: METRICS.ms(20),
    marginLeft: METRICS.ms(8),
  },
  reportInput: {
    minHeight: METRICS.s(72),
    maxHeight: METRICS.s(110),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: METRICS.ms(12),
    padding: METRICS.ms(12),
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(14),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    textAlignVertical: 'top',
  },
  reportSubmitBtn: {
    backgroundColor: COLORS.PRIMARY,
    borderRadius: 999,
    paddingVertical: METRICS.ms(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportSubmitBtnDisabled: {
    opacity: 0.6,
  },
  reportSubmitText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
});
