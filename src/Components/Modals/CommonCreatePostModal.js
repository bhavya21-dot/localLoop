import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Platform,
  Keyboard,
  StatusBar,
} from 'react-native';
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import ImagePickerModal from './ImagePickerModal';
import {
  cameraVideo,
  pickFromCamera,
  pickFromGallery,
  ToastMessage,
} from '../../Helpers';
import { ICONS } from '../../Config';
import { Button } from '../Common';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from '../Common/ModalToastHost';

const MAX_MEDIA_COUNT = 5;

const POST_TYPE = {
  free_items: {
    postTypeId: 2,
    label: 'Free Items',
    leadText: 'Add Free Items for all',
    icon: ICONS.FREE_ITEMS_SELECTED,
    emptyError: 'Please enter a description for your free item.',
  },
  borrow: {
    postTypeId: 3,
    label: 'Borrow',
    leadText: 'Add items for borrow',
    icon: ICONS.BORROW_SELECTED,
    emptyError: 'Please enter a description for what you want to borrow.',
  },
  swap: {
    postTypeId: 4,
    label: 'Swap',
    leadText: 'Add items for swap',
    icon: ICONS.SWAP_SELECTED,
    emptyError: 'Please enter a description for your swap.',
  },
  tips: {
    postTypeId: 5,
    label: 'Tips',
    leadText: 'Add items for tips',
    icon: ICONS.TIPS_SELECTED,
    emptyError: 'Please enter your tip first.',
  },
  local_bargains: {
    postTypeId: 6,
    label: 'Local Bargains',
    leadText: 'Add items for bargain',
    icon: ICONS.BARGAIN_SELECTED,
    emptyError: 'Please enter details about the bargain.',
  },
};

const CommonCreatePostModal = ({
  visible,
  postTypeKey = 'free_items',
  postTypeId,
  badgeLabel,
  leadText,
  badgeIcon,
  areaLabel,
  onClose,
  onPickMedia,
  onSubmit,
  loading,
  submitError = '',
  onTextChange,
}) => {
  /* ----------------------------------------------------------------
SCREEN STATE & DERIVED DATA
------------------------------------------------------------------- */

  const [descriptionText, setDescriptionText] = useState('');
  const [descriptionError, setDescriptionError] = useState('');
  const [mediaList, setMediaList] = useState([]);
  const [mediaChoiceVisible, setMediaChoiceVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const isIOS = Platform.OS === 'ios';
  const [fullHeight, setFullHeight] = useState(0);

  const scrollRef = useRef(null);
  const infoBoxY = useRef(0);
  const inputY = useRef(0);
  const inputHeight = useRef(0);
  const scrollHeight = useRef(0);
  const scrollOffset = useRef(0);
  const inputFocusedRef = useRef(false);

  const activeConfig = useMemo(() => {
    const base = POST_TYPE[postTypeKey] || POST_TYPE.free_items;
    return {
      postTypeId: postTypeId ?? base.postTypeId,
      label: badgeLabel || base.label,
      leadText: leadText || base.leadText,
      icon: badgeIcon || base.icon,
      emptyError: base.emptyError,
    };
  }, [postTypeKey, postTypeId, badgeLabel, leadText, badgeIcon]);

  /* ----------------------------------------------------------------
KEYBOARD HANDLING
------------------------------------------------------------------- */

  const scrollInputIntoView = useCallback(() => {
    const inputBottom = infoBoxY.current + inputY.current + inputHeight.current;
    const visibleBottom =
      scrollOffset.current + scrollHeight.current - METRICS.ms(16);

    if (inputBottom <= visibleBottom) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, infoBoxY.current + inputY.current - METRICS.ms(16)),
        animated: true,
      });
      return;
    }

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

    const showSub = Keyboard.addListener(
      isIOS ? 'keyboardWillShow' : 'keyboardDidShow',
      e => {
        if (isIOS) Keyboard.scheduleLayoutAnimation(e);
        setKeyboardHeight(e?.endCoordinates?.height ?? 0);
      },
    );
    const hideSub = Keyboard.addListener(
      isIOS ? 'keyboardWillHide' : 'keyboardDidHide',
      e => {
        if (isIOS && e) Keyboard.scheduleLayoutAnimation(e);
        setKeyboardHeight(0);
      },
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [isIOS, visible]);

  useEffect(() => {
    if (keyboardHeight > 0 && inputFocusedRef.current) {
      const id = setTimeout(scrollInputIntoView, 100);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [keyboardHeight, scrollInputIntoView]);

  /* ----------------------------------------------------------------
FORM RESET
------------------------------------------------------------------- */

  const resetForm = useCallback(() => {
    setDescriptionText('');
    setDescriptionError('');
    setMediaList([]);
    setMediaChoiceVisible(false);
  }, []);

  const handleCloseModal = useCallback(() => {
    resetForm();
    onClose?.();
  }, [onClose, resetForm]);

  useEffect(() => {
    if (!visible && !mediaChoiceVisible) {
      setDescriptionText('');
      setDescriptionError('');
      setMediaList([]);
    }
  }, [visible, mediaChoiceVisible]);

  /* ----------------------------------------------------------------
MEDIA SELECTION & REMOVAL
------------------------------------------------------------------- */

  const handleOpenMediaChoice = useCallback(() => {
    if (mediaList.length >= MAX_MEDIA_COUNT) {
      ToastMessage.error(t(i18nKeys.ERROR.MAX_MEDIA), 2500);
      return;
    }
    setMediaChoiceVisible(true);
  }, [mediaList.length]);

  const handleSelectVideo = useCallback(async () => {
    setMediaChoiceVisible(false);
    const remainingSlots = MAX_MEDIA_COUNT - mediaList.length;

    setTimeout(async () => {
      const picked = await cameraVideo({ remainingSlots });

      if (picked?.length > 0) {
        setMediaList(prev => [...prev, ...picked].slice(0, MAX_MEDIA_COUNT));
      }
    }, 150);
  }, [mediaList.length]);

  const handleSelectCamera = useCallback(async () => {
    setMediaChoiceVisible(false);
    const remainingSlots = MAX_MEDIA_COUNT - mediaList.length;

    setTimeout(async () => {
      const picked =
        typeof onPickMedia === 'function'
          ? await onPickMedia({
              source: 'camera',
              postTypeKey,
              remainingSlots,
              currentCount: mediaList.length,
            })
          : await pickFromCamera({ remainingSlots });

      if (picked?.length > 0) {
        setMediaList(prev => [...prev, ...picked].slice(0, MAX_MEDIA_COUNT));
      }
    }, 150);
  }, [mediaList.length, onPickMedia, postTypeKey]);

  const handleSelectGallery = useCallback(async () => {
    setMediaChoiceVisible(false);
    const remainingSlots = MAX_MEDIA_COUNT - mediaList.length;

    setTimeout(async () => {
      const picked =
        typeof onPickMedia === 'function'
          ? await onPickMedia({
              source: 'gallery',
              postTypeKey,
              remainingSlots,
              currentCount: mediaList.length,
            })
          : await pickFromGallery({ remainingSlots });

      if (picked?.length > 0) {
        setMediaList(prev => [...prev, ...picked].slice(0, MAX_MEDIA_COUNT));
      }
    }, 150);
  }, [mediaList.length, onPickMedia, postTypeKey]);

  const handleRemoveMedia = useCallback(indexToRemove => {
    setMediaList(prev => prev.filter((_, idx) => idx !== indexToRemove));
  }, []);

  /* ----------------------------------------------------------------
FORM SUBMISSION
------------------------------------------------------------------- */

  const handleDescriptionChange = useCallback(
    text => {
      setDescriptionText(text);
      setDescriptionError('');
      onTextChange?.();
    },
    [onTextChange],
  );

  const handlePost = useCallback(() => {
    const trimmed = descriptionText.trim();
    if (!trimmed) {
      setDescriptionError(activeConfig.emptyError);
      return;
    }

    setDescriptionError('');
    onSubmit?.({
      postTypeKey,
      postTypeId: activeConfig.postTypeId,
      descriptionText: trimmed,
      media: mediaList,
      areaLabel,
    });
  }, [
    activeConfig.emptyError,
    activeConfig.postTypeId,
    areaLabel,
    descriptionText,
    mediaList,
    onSubmit,
    postTypeKey,
  ]);

  const screenHeight = fullHeight || METRICS.screenHeight;
  const cardHeight = screenHeight * 0.75;
  const centeredTop = (screenHeight - cardHeight) / 2;
  const topGap = isIOS ? METRICS.ms(54) : (StatusBar.currentHeight ?? 24) + 8;

  const isKeyboardOpen = keyboardHeight > 0;
  const cardTop = isKeyboardOpen ? Math.min(centeredTop, topGap) : centeredTop;

  // How much of the card is hidden behind the keyboard
  const keyboardOverlap = isKeyboardOpen
    ? Math.max(0, cardTop + cardHeight - (screenHeight - keyboardHeight))
    : 0;

  return (
    <>
      <Modal
        visible={visible && !mediaChoiceVisible}
        transparent
        animationType="fade"
        statusBarTranslucent={Platform.OS === 'android'}
        onRequestClose={handleCloseModal}
      >
        <View
          style={[styles.backdrop, { paddingTop: cardTop }]}
          onLayout={e => {
            const { height } = e.nativeEvent.layout;
            setFullHeight(prev => Math.max(prev, height));
          }}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleCloseModal}
          />

          <View
            style={[
              styles.modalCard,
              { height: cardHeight },
              isKeyboardOpen && {
                paddingBottom: keyboardOverlap + METRICS.ms(10),
              },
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
              >
                <Image source={ICONS.MODAL_CLOSE} resizeMode="cover" />
              </TouchableOpacity>
            </View>

            <Text style={styles.postingInText}>
              {t(i18nKeys.TEXTS.POSTING_IN)}
              {areaLabel}
            </Text>

            <View style={styles.badgeWrapper}>
              <View style={styles.typeBadge}>
                {activeConfig.icon ? (
                  <Image
                    source={activeConfig.icon}
                    resizeMode="contain"
                    style={styles.badgeIcon}
                  />
                ) : null}
                <Text style={styles.badgeLabel}>{activeConfig.label}</Text>
              </View>
            </View>

            <ScrollView
              ref={scrollRef}
              style={styles.formScrollView}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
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
                style={styles.infoBox}
                onLayout={event => {
                  infoBoxY.current = event.nativeEvent.layout.y;
                }}
              >
                <Text style={styles.infoLead}>{activeConfig.leadText}</Text>
                <Text style={styles.sectionLabel}>
                  {t(i18nKeys.TEXTS.ADD_MEDIA)}
                </Text>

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
                        hitSlop={styles.hitSlop}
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
                </View>

                <Text style={styles.mediaHint}>
                  {t(i18nKeys.TEXTS.MEDIA_HINT)}
                </Text>

                <View style={styles.divider} />

                <Text style={styles.descriptionLabel}>
                  {t(i18nKeys.TEXTS.DESCRIPTION)}
                </Text>
                <TextInput
                  value={descriptionText}
                  onChangeText={handleDescriptionChange}
                  placeholder={t(i18nKeys.PLACEHOLDERS.ADD_TEXT)}
                  placeholderTextColor={COLORS.TEXT_MUTED}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.descriptionInput,
                    (descriptionError || submitError) && styles.inputError,
                  ]}
                  editable={!loading}
                  onLayout={event => {
                    inputY.current = event.nativeEvent.layout.y;
                    inputHeight.current = event.nativeEvent.layout.height;
                  }}
                  onFocus={() => {
                    inputFocusedRef.current = true;
                    setTimeout(scrollInputIntoView, 140);
                  }}
                  onBlur={() => {
                    inputFocusedRef.current = false;
                  }}
                  onContentSizeChange={() => {
                    if (inputFocusedRef.current) scrollInputIntoView();
                  }}
                />

                {descriptionError || submitError ? (
                  <Text style={styles.inputErrorText}>
                    {descriptionError || submitError}
                  </Text>
                ) : null}
              </View>
            </ScrollView>

            <View style={styles.footerContainer}>
              <Button
                loading={loading}
                title={
                  loading
                    ? t(i18nKeys.BUTTONS.POSTING)
                    : t(i18nKeys.BUTTONS.POST)
                }
                onPress={handlePost}
                buttonStyle={styles.submitButton}
              />
            </View>
          </View>
        </View>

        {visible && !mediaChoiceVisible ? <ModalToastHost /> : null}
      </Modal>

      <ImagePickerModal
        visible={mediaChoiceVisible}
        onClose={() => setMediaChoiceVisible(false)}
        onCameraPress={handleSelectCamera}
        onCameraVideoPress={handleSelectVideo}
        onGalleryPress={handleSelectGallery}
      />
    </>
  );
};

export default CommonCreatePostModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-start',
    backgroundColor: COLORS.MODAL_OVERLAY,
    paddingHorizontal: METRICS.ms(18),
  },
  modalCard: {
    //height: '75%',
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(24),
    paddingHorizontal: METRICS.ms(12),
    paddingBottom: METRICS.ms(16),
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  keyboardOpenModalCard: {
    height: '62%',
    paddingTop: METRICS.ms(16),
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
  postingInText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.PRIMARY,
    textAlign: 'center',
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(26),
  },
  scrollContent: {
    paddingBottom: METRICS.ms(10),
  },
  formScrollView: {
    flex: 1,
  },
  badgeWrapper: {
    alignItems: 'center',
    zIndex: 2,
    marginBottom: METRICS.ms(-16),
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.PRIMARY,
    paddingHorizontal: METRICS.ms(20),
    paddingVertical: METRICS.ms(8),
    borderRadius: 999,
    gap: METRICS.ms(6),
    elevation: 2,
  },
  badgeIcon: {
    width: METRICS.s(15),
    height: METRICS.s(15),
  },
  badgeLabel: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  infoBox: {
    backgroundColor: COLORS.LIGHT_BLUE,
    borderRadius: METRICS.ms(16),
    paddingTop: METRICS.ms(24),
    paddingHorizontal: METRICS.ms(14),
    paddingBottom: METRICS.ms(14),
  },
  infoLead: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    marginVertical: METRICS.ms(12),
  },
  sectionLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(5),
  },
  mediaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: METRICS.ms(8),
    marginBottom: METRICS.ms(3),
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
    marginTop: METRICS.s(4),
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
    opacity: 0.45,
    marginVertical: METRICS.ms(14),
  },
  descriptionLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(8),
  },
  descriptionInput: {
    minHeight: METRICS.s(100),
    maxHeight: METRICS.s(120),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(12),
    paddingVertical: METRICS.ms(10),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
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
  footerContainer: {
    alignItems: 'center',
    marginBottom: METRICS.s(8),
  },
  submitButton: {
    borderRadius: METRICS.ms(14),
    height: METRICS.s(52),
  },
  hitSlop: {
    top: 6,
    bottom: 6,
    left: 6,
    right: 6,
  },
});
