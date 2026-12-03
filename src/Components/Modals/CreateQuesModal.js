import {
  StyleSheet,
  Text,
  View,
  Modal,
  Keyboard,
  LayoutAnimation,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Platform,
  TextInput,
  ScrollView,
  Image,
  useWindowDimensions,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToastMessage } from '../../Helpers';
import { ICONS } from '../../Config';
import { Button } from '../Common';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { pickFromCamera, pickFromGallery } from '../../Helpers';
import ImagePickerModal from './ImagePickerModal';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from '../Common/ModalToastHost';

/* ----------------------------------------------------------------
QUESTION EXAMPLES & CONSTANTS
-------------------------------------------------------------------*/

const EXAMPLES = [
  '1. How can i fix a leaking tap cheaply?',
  '2. Is there a cheaper place for phone repairs in M9?',
  '3. Any free ways to insulate a flat?',
];

const MAX_MEDIA_COUNT = 5;

const CreateQuesModal = ({
  visible,
  areaLabel,
  onClose,
  onPickMedia,
  onSubmit,
  submitError = '',
  onTextChange,
  loading = false,
}) => {
  /* ----------------------------------------------------------------
SCREEN STATE
------------------------------------------------------------------- */

  const [questionText, setQuestionText] = useState('');
  const [questionError, setQuestionError] = useState('');
  const [mediaList, setMediaList] = useState([]);
  const [mediaChoiceVisible, setMediaChoiceVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const { height: screenHeight } = useWindowDimensions();
  const isCompactHeight = screenHeight < 720;

  const scrollRef = useRef(null);
  const infoBoxY = useRef(0);
  const inputY = useRef(0);
  const inputHeight = useRef(0);
  const scrollHeight = useRef(0);
  const scrollOffset = useRef(0);
  const inputFocusedRef = useRef(false);

  /* ----------------------------------------------------------------
KEYBOARD HANDLING
------------------------------------------------------------------- */

  const scrollInputIntoView = useCallback(() => {
    const inputBottom = infoBoxY.current + inputY.current + inputHeight.current;
    const visibleBottom =
      scrollOffset.current + scrollHeight.current - METRICS.ms(16);

    if (inputBottom <= visibleBottom) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, inputBottom - scrollHeight.current + METRICS.ms(16)),
      animated: true,
    });
  }, []);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return undefined;
    }

    const isIOS = Platform.OS === 'ios';
    const showSub = Keyboard.addListener(
      isIOS ? 'keyboardWillShow' : 'keyboardDidShow',
      e => {
        if (isIOS)
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboardHeight(e?.endCoordinates?.height ?? 0);
      },
    );
    const hideSub = Keyboard.addListener(
      isIOS ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        if (isIOS)
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboardHeight(0);
      },
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  useEffect(() => {
    if (keyboardHeight > 0 && inputFocusedRef.current) {
      const id = setTimeout(scrollInputIntoView, 60);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [keyboardHeight, scrollInputIntoView]);

  const resetForm = useCallback(() => {
    setQuestionText('');
    setQuestionError('');
    setMediaList([]);
    setMediaChoiceVisible(false);
  }, []);

  const handleCloseModal = useCallback(() => {
    resetForm();
    onClose?.();
  }, [onClose, resetForm]);

  useEffect(() => {
    if (!visible) {
      setQuestionText('');
      setQuestionError('');
      setMediaList([]);
    }
  }, [visible]);

  /* ----------------------------------------------------------------
MEDIA SELECTION & REMOVAL
------------------------------------------------------------------- */

  const handleOpenMediaChoice = useCallback(() => {
    if (mediaList.length >= MAX_MEDIA_COUNT) {
      ToastMessage.error(t(i18nKeys.ERROR.MAX_MEDIA), 2500);
      return;
    }
    setMediaChoiceVisible(true);
  }, [mediaList.length, t]);

  const handleSelectCamera = useCallback(async () => {
    setMediaChoiceVisible(false);
    const remainingSlots = MAX_MEDIA_COUNT - mediaList.length;

    setTimeout(async () => {
      const picked = await pickFromCamera({ remainingSlots });
      if (picked.length > 0) {
        setMediaList(prev => [...prev, ...picked].slice(0, MAX_MEDIA_COUNT));
      }
    }, 150);
  }, [mediaList.length]);

  const handleSelectGallery = useCallback(async () => {
    setMediaChoiceVisible(false);
    const remainingSlots = MAX_MEDIA_COUNT - mediaList.length;

    setTimeout(async () => {
      const picked = await pickFromGallery({ remainingSlots });
      if (picked.length > 0) {
        setMediaList(prev => [...prev, ...picked].slice(0, MAX_MEDIA_COUNT));
      }
    }, 150);
  }, [mediaList.length]);

  const handleRemoveMedia = useCallback(indexToRemove => {
    setMediaList(prev => prev.filter((_, idx) => idx !== indexToRemove));
  }, []);

  /* ----------------------------------------------------------------
FORM SUBMISSION
------------------------------------------------------------------- */

  const handleQuestionChange = useCallback(
    text => {
      setQuestionText(text);
      setQuestionError('');
      onTextChange?.();
    },
    [onTextChange],
  );

  const handlePost = useCallback(() => {
    if (loading) return;
    const trimmed = questionText.trim();
    if (!trimmed) {
      setQuestionError('Please enter your question first.');
      return;
    }

    setQuestionError('');
    onSubmit?.({
      questionText: trimmed,
      media: mediaList,
      areaLabel,
    });
  }, [areaLabel, loading, mediaList, onSubmit, questionText]);

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleCloseModal}
      >
        <TouchableWithoutFeedback onPress={handleCloseModal}>
          <View style={[styles.backdrop, { paddingBottom: keyboardHeight }]}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View
                style={[
                  styles.modalCard,
                  isCompactHeight && styles.compactModalCard,
                ]}
              >
                <View style={styles.headerRow}>
                  <View style={styles.headerSpacer} />
                  <Text style={styles.title}>
                    {t(i18nKeys.HEADERS.CREATE_POST)}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeButton}
                    activeOpacity={0.8}
                    onPress={handleCloseModal}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    disabled={loading}
                  >
                    <Image source={ICONS.MODAL_CLOSE} resizeMode="cover" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.postingInText}>
                  {t(i18nKeys.TEXTS.POSTING_IN)}
                  {areaLabel}
                </Text>

                <View
                  style={[
                    styles.badgeWrapper,
                    isCompactHeight && styles.compactBadgeWrapper,
                  ]}
                >
                  <View style={styles.questionBadge}>
                    {ICONS.QUESTION_SELECTED ? (
                      <Image
                        source={ICONS.QUESTION_SELECTED}
                        resizeMode="contain"
                        style={styles.badgeIcon}
                      />
                    ) : (
                      <Text style={styles.badgeFallbackIcon}>?</Text>
                    )}
                    <Text style={styles.badgeLabel}>Question</Text>
                  </View>
                </View>

                <ScrollView
                  ref={scrollRef}
                  style={styles.formScrollView}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  //keyboardDismissMode="on-drag"
                  nestedScrollEnabled
                  contentContainerStyle={styles.scrollContent}
                  onLayout={e => {
                    scrollHeight.current = e.nativeEvent.layout.height;
                  }}
                  onScroll={e => {
                    scrollOffset.current = e.nativeEvent.contentOffset.y;
                  }}
                  scrollEventThrottle={16}
                >
                  <View
                    style={[
                      styles.infoBox,
                      isCompactHeight && styles.compactInfoBox,
                    ]}
                    onLayout={e => {
                      infoBoxY.current = e.nativeEvent.layout.y;
                    }}
                  >
                    <Text style={styles.infoLead}>
                      Ask money saving questions to your neighbour...
                    </Text>

                    <Text style={styles.examplesHeading}>
                      {t(i18nKeys.LABELS.EXAMPLES)}
                    </Text>
                    {EXAMPLES.map(example => (
                      <Text key={example} style={styles.exampleItem}>
                        {example}
                      </Text>
                    ))}

                    <Text style={styles.sectionLabel}>
                      {t(i18nKeys.LABELS.ADD_QUESTION)}
                    </Text>
                    <TextInput
                      value={questionText}
                      onChangeText={handleQuestionChange}
                      placeholder={t(i18nKeys.PLACEHOLDERS.ADD_TEXT)}
                      placeholderTextColor={COLORS.TEXT_MUTED}
                      multiline
                      textAlignVertical="top"
                      style={[
                        styles.questionInput,
                        (questionError || submitError) && styles.inputError,
                      ]}
                      editable={!loading}
                      onLayout={e => {
                        inputY.current = e.nativeEvent.layout.y;
                        inputHeight.current = e.nativeEvent.layout.height;
                      }}
                      onFocus={() => {
                        inputFocusedRef.current = true;
                        setTimeout(scrollInputIntoView, 120);
                      }}
                      onBlur={() => {
                        inputFocusedRef.current = false;
                      }}
                    />
                    {questionError || submitError ? (
                      <Text style={styles.inputErrorText}>
                        {questionError || submitError}
                      </Text>
                    ) : null}

                    <View style={styles.mediaHeaderRow}>
                      <Text style={styles.sectionLabel}>
                        {t(i18nKeys.TEXTS.ADD_MEDIA)}
                      </Text>
                      <Text style={styles.optionalLabel}>
                        {t(i18nKeys.TEXTS.OPTIONAL)}
                      </Text>
                    </View>

                    <View style={styles.mediaRow}>
                      {mediaList.map((item, index) => (
                        <View
                          key={`${item.uri || 'media'}-${index}`}
                          style={styles.mediaThumbWrapper}
                        >
                          <Image
                            source={{ uri: item.uri }}
                            resizeMode="cover"
                            style={styles.mediaThumb}
                          />
                          <TouchableOpacity
                            style={styles.removeBadge}
                            activeOpacity={0.85}
                            onPress={() => handleRemoveMedia(index)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            disabled={loading}
                          >
                            <Image
                              source={ICONS.REMOVE_MODAL}
                              resizeMode="cover"
                              style={styles.removeBadge}
                            />
                          </TouchableOpacity>
                        </View>
                      ))}

                      {mediaList.length < MAX_MEDIA_COUNT && (
                        <TouchableOpacity
                          style={styles.addMediaBox}
                          activeOpacity={0.8}
                          onPress={handleOpenMediaChoice}
                          disabled={loading}
                        >
                          {ICONS.IMAGE_SELECTION_MODAL ? (
                            <Image
                              source={ICONS.IMAGE_SELECTION_MODAL}
                              resizeMode="cover"
                              style={styles.addMediaIcon}
                            />
                          ) : (
                            <Text style={styles.addMediaFallback}>+</Text>
                          )}
                        </TouchableOpacity>
                      )}

                      <Text style={styles.mediaHint}>
                        {t(i18nKeys.TEXTS.MEDIA_HINT)}
                      </Text>
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.footerContainer}>
                  <Button
                    title={
                      loading
                        ? t(i18nKeys.BUTTONS.POSTING)
                        : t(i18nKeys.BUTTONS.POST)
                    }
                    onPress={handlePost}
                    buttonStyle={styles.submitButton}
                    loading={loading}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>

        {visible ? <ModalToastHost /> : null}
        <ImagePickerModal
          visible={mediaChoiceVisible}
          onClose={() => setMediaChoiceVisible(false)}
          onCameraPress={handleSelectCamera}
          onGalleryPress={handleSelectGallery}
        />
      </Modal>
    </>
  );
};

export default CreateQuesModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: COLORS.MODAL_OVERLAY,
    paddingHorizontal: METRICS.ms(18),
  },
  modalCard: {
    height: '76%',
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(30),
    paddingHorizontal: METRICS.ms(12),
    paddingBottom: METRICS.ms(16),
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  compactModalCard: {
    height: '88%',
    paddingTop: METRICS.ms(18),
    paddingBottom: METRICS.ms(10),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: METRICS.s(32),
  },
  title: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
  },
  closeButton: {
    width: METRICS.s(24),
    height: METRICS.s(24),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconText: {
    fontSize: METRICS.ms(13),
    color: COLORS.WHITE,
    fontWeight: '700',
    lineHeight: METRICS.ms(15),
  },
  postingInText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.PRIMARY,
    textAlign: 'center',
    marginTop: METRICS.ms(4),
    marginBottom: METRICS.ms(18),
  },
  scrollContent: {
    paddingBottom: METRICS.ms(12),
  },
  formScrollView: {
    flex: 1,
  },
  badgeWrapper: {
    alignItems: 'center',
    zIndex: 2,
    marginBottom: METRICS.ms(-16),
  },
  compactBadgeWrapper: {
    marginBottom: METRICS.ms(2),
  },
  questionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.PRIMARY,
    paddingHorizontal: METRICS.ms(16),
    paddingVertical: METRICS.ms(7),
    borderRadius: 999,
    gap: METRICS.ms(6),
    elevation: 2,
  },
  badgeIcon: {
    width: METRICS.s(15),
    height: METRICS.s(15),
    tintColor: COLORS.WHITE,
  },
  badgeFallbackIcon: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Bold,
  },
  badgeLabel: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  infoBox: {
    backgroundColor: COLORS.LIGHT_BLUE,
    borderRadius: METRICS.ms(16),
    paddingTop: METRICS.ms(22),
    paddingHorizontal: METRICS.ms(14),
    paddingBottom: METRICS.ms(12),
    marginBottom: METRICS.ms(12),
  },
  compactInfoBox: {
    paddingTop: METRICS.ms(14),
  },
  infoLead: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    marginVertical: METRICS.ms(14),
  },
  examplesHeading: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(12),
  },
  exampleItem: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    lineHeight: METRICS.ms(24),
  },
  sectionLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginTop: METRICS.ms(20),
    marginBottom: METRICS.ms(6),
  },
  questionInput: {
    minHeight: METRICS.s(60),
    maxHeight: METRICS.s(70),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(12),
    paddingVertical: METRICS.ms(10),
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(1),
  },
  inputError: {
    borderColor: COLORS.RED,
  },
  inputErrorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    marginTop: METRICS.ms(5),
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionalLabel: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
    marginBottom: METRICS.ms(-12),
  },
  mediaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: METRICS.ms(8),
    marginBottom: METRICS.ms(8),
  },
  mediaThumbWrapper: {
    position: 'relative',
    width: METRICS.s(50),
    height: METRICS.s(45),
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(10),
  },
  removeBadge: {
    position: 'absolute',
    top: METRICS.ms(-2),
    right: METRICS.ms(-2),
    width: METRICS.s(14),
    height: METRICS.s(14),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBadgeText: {
    color: COLORS.WHITE,
    fontSize: METRICS.ms(10),
    fontWeight: '700',
    lineHeight: METRICS.ms(12),
  },
  addMediaBox: {
    width: METRICS.s(54),
    height: METRICS.s(54),
    borderRadius: METRICS.ms(10),
    backgroundColor: COLORS.LIGHT_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMediaIcon: {
    width: '100%',
    height: '100%',
  },
  addMediaFallback: {
    fontSize: METRICS.ms(22),
    color: COLORS.PRIMARY,
    fontWeight: '600',
  },
  mediaHint: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  footerContainer: {
    alignItems: 'center',
    marginBottom: METRICS.s(10),
  },
  submitButton: {
    borderRadius: METRICS.ms(14),
    height: METRICS.s(60),
  },
});
