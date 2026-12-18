import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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

const MAX_REPORT_LENGTH = 300;

const DEFAULT_REPORT_OPTIONS = [
  { id: 1, label: 'Spam or irrelevant content' },
  { id: 2, label: 'Harassment or inappropriate behavior' },
  { id: 3, label: 'Misleading information' },
  { id: 4, label: 'Other' },
];

const ReportPostModal = ({
  visible,
  post,
  deal,
  comment,
  options = DEFAULT_REPORT_OPTIONS,
  isSubmitting = false,
  onClose,
  onSubmit,
}) => {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef(null);

  const resolvedOptions = useMemo(
    () =>
      Array.isArray(options) && options.length > 0
        ? options
        : DEFAULT_REPORT_OPTIONS,
    [options],
  );

  const [selectedOptionId, setSelectedOptionId] = useState(
    resolvedOptions[0]?.id ?? 1,
  );
  const [otherReport, setOtherReport] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const isLimitReached = otherReport.length >= MAX_REPORT_LENGTH;

  useEffect(() => {
    if (visible) {
      setSelectedOptionId(resolvedOptions[0]?.id ?? 1);
      setOtherReport('');
    } else {
      setKeyboardHeight(0);
    }
  }, [visible, resolvedOptions]);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onKeyboardShow = event => {
      const height = event?.endCoordinates?.height ?? 0;
      setKeyboardHeight(height);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    };

    const onKeyboardHide = () => {
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(showEvent, onKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, onKeyboardHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleConfirm = () => {
    const dealId = deal?.id ?? deal?.business_deal_id ?? deal?.deal_id;
    const postId = post?.id;
    const commentId = comment?.id ?? comment?.comment_id;
    if ((!postId && dealId == null && commentId == null) || isSubmitting) {
      return;
    }

    if (commentId != null) {
      onSubmit?.({
        comment_id: Number.isNaN(Number(commentId))
          ? commentId
          : Number(commentId),
        report_option_id: Number(selectedOptionId),
        other_report: otherReport.trim(),
        comment_type: 1,
      });
      return;
    }

    if (dealId != null) {
      onSubmit?.({
        business_deal_id: Number.isNaN(Number(dealId))
          ? dealId
          : Number(dealId),
        report_option_id: Number(selectedOptionId),
        other_report: otherReport.trim(),
      });
      return;
    }

    onSubmit?.({
      post_id: Number.isNaN(Number(postId)) ? postId : Number(postId),
      report_option_id: Number(selectedOptionId),
      other_report: otherReport.trim(),
    });
  };

  const handleInputFocus = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const isKeyboardVisible = keyboardHeight > 0;

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="slide"
      statusBarTranslucent={Platform.OS === 'android'}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalOverlay,
          isKeyboardVisible ? { paddingBottom: keyboardHeight } : null,
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.reportSheet,
            {
              paddingBottom: isKeyboardVisible
                ? METRICS.ms(14)
                : Math.max(insets.bottom, METRICS.ms(18)),
              maxHeight: isKeyboardVisible ? '72%' : '88%',
            },
          ]}
        >
          <View style={styles.reportHeader}>
            <Text style={styles.reportTitle}>
              {comment ? 'Report Comment' : t(i18nKeys.HEADERS.REPORT_POST)}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onClose}
              hitSlop={styles.hitSlop}
              style={styles.closeCircle}
            >
              <Text style={styles.closeFallbackText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {resolvedOptions.map(opt => {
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

            <View style={styles.inputWrapper}>
              <TextInput
                value={otherReport}
                onChangeText={setOtherReport}
                onFocus={handleInputFocus}
                placeholder={t(i18nKeys.PLACEHOLDERS.REPORT_DETAILS)}
                placeholderTextColor={COLORS.TEXT_SECONDARY}
                style={[
                  styles.reportInput,
                  isLimitReached && styles.reportInputLimitReached,
                ]}
                multiline
                maxLength={MAX_REPORT_LENGTH}
              />

              {isLimitReached ? (
                <Text style={styles.limitErrorText}>
                  Maximum limit of {MAX_REPORT_LENGTH} characters reached.
                </Text>
              ) : null}
            </View>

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
          </ScrollView>
        </View>
      </View>

      {visible ? <ModalToastHost /> : null}
    </Modal>
  );
};

export default ReportPostModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  reportSheet: {
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(22),
    borderTopRightRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(16),
    paddingHorizontal: METRICS.ms(20),
  },
  scrollContent: {
    paddingBottom: METRICS.ms(12),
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
  inputWrapper: {
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(1),
  },
  reportInput: {
    minHeight: METRICS.s(72),
    maxHeight: METRICS.s(110),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: METRICS.ms(12),
    padding: METRICS.ms(12),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    textAlignVertical: 'top',
  },
  reportInputLimitReached: {
    borderColor: COLORS.RED,
  },
  limitErrorText: {
    marginTop: METRICS.ms(6),
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.RED,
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
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
