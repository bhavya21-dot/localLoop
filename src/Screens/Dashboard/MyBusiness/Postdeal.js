import {
  StyleSheet,
  Text,
  View,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ImageBackground,
} from 'react-native';
import React, {
  useCallback,
  useState,
  useMemo,
  useEffect,
  useRef,
} from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createThumbnail } from 'react-native-create-thumbnail';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { ICONS, IMAGES, CONST } from '../../../Config';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import {
  AdaptiveScrollView,
  Button,
  DropdownInput,
  Input,
  TitleHeader,
} from '../../../Components/Common';
import { ImagePickerModal, CalendarModal } from '../../../Components/Modals';
import {
  ToastMessage,
  formatDateLabel,
  formatApiDateTime,
  pickFromCamera,
  pickFromGallery,
  cameraVideo,
  preparePostMediaFiles,
} from '../../../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import {
  clearPostDeal,
  addLocalBusinessDeal,
  postDealFailed,
  postDealRequest,
} from '../../../Redux/Slices/BusinessSlice';

const MAX_MEDIA_COUNT = 5;
const isVideoMedia = item =>
  item?.type === 'video' || item?.mime?.startsWith('video/');

/* ----------------------------------------------------------------
MEDIA PICKER (memoised so typing in the form doesn't re-render it)
-------------------------------------------------------------------*/

const MediaPicker = React.memo(function MediaPicker({
  selectedMedia,
  disabled,
  onAddPress,
  onRemove,
}) {
  const primaryMedia = selectedMedia[0] ?? null;
  const primaryIsVideo = primaryMedia ? isVideoMedia(primaryMedia) : false;
  const primaryPreviewUri =
    primaryMedia?.thumbnailUri ?? (primaryIsVideo ? null : primaryMedia?.uri);

  return (
    <View style={[styles.sectionBlock, styles.photoSection]}>
      <View style={styles.photoLabelRow}>
        <Text style={styles.fieldLabel}>{t(i18nKeys.TEXTS.ADD_MEDIA)}</Text>
        <Text style={styles.photoOptionalText}>
          {t(i18nKeys.TEXTS.OPTIONAL)}
        </Text>
      </View>

      <View style={styles.photoDropzone}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onAddPress}
          style={styles.photoPickerTouch}
          disabled={disabled}
        >
          {primaryMedia ? (
            primaryPreviewUri ? (
              <Image
                source={{ uri: primaryPreviewUri }}
                resizeMode="cover"
                resizeMethod="resize"
                style={styles.photoPreviewImage}
              />
            ) : (
              <View
                style={[styles.photoPreviewImage, styles.videoPreviewFallback]}
              >
                <Text style={styles.videoPreviewText}>
                  {t(i18nKeys.LABELS.VIDEO)}
                </Text>
              </View>
            )
          ) : (
            <ImageBackground
              source={IMAGES.ADD_PHOTO_BG}
              resizeMode="cover"
              style={styles.addPhotoBg}
            >
              <Image
                source={ICONS.ADD_PHOTO}
                resizeMode="contain"
                style={styles.addPhotoIcon}
              />
              <Text style={styles.addPhotoText}>
                {t(i18nKeys.PLACEHOLDERS.ADD_PHOTO)}
              </Text>
              <Text style={styles.photoHintText}>
                {t(i18nKeys.TEXTS.OPTIONAL_PHOTOS)}
              </Text>
            </ImageBackground>
          )}
        </TouchableOpacity>

        {primaryMedia ? (
          <>
            {primaryIsVideo ? (
              <View style={styles.videoBadge}>
                <Text style={styles.videoBadgeText}>
                  {t(i18nKeys.LABELS.VIDEO)}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onRemove(0)}
              style={styles.photoRemoveButton}
              disabled={disabled}
              hitSlop={styles.hitSlop}
            >
              <Image
                source={ICONS.REMOVE_MODAL}
                resizeMode="contain"
                style={styles.photoRemoveIcon}
              />
            </TouchableOpacity>
          </>
        ) : null}
      </View>

      {selectedMedia.length > 0 ? (
        <View style={styles.mediaGrid}>
          {selectedMedia.slice(1).map((item, index) => {
            const i = index + 1;
            const isVideo = isVideoMedia(item);
            const previewUri = item?.thumbnailUri ?? item?.uri;
            return (
              <View
                key={`${item?.uri ?? 'media'}-${i}`}
                style={styles.mediaThumbWrapper}
              >
                {previewUri && (!isVideo || item?.thumbnailUri) ? (
                  <Image
                    source={{ uri: previewUri }}
                    resizeMode="cover"
                    resizeMethod="resize"
                    style={styles.mediaThumb}
                  />
                ) : (
                  <View style={styles.videoPreviewFallback}>
                    <Text style={styles.videoPreviewText}>
                      {t(i18nKeys.LABELS.VIDEO)}
                    </Text>
                  </View>
                )}
                {isVideo ? (
                  <View style={styles.videoBadge}>
                    <Text style={styles.videoBadgeText}>
                      {t(i18nKeys.LABELS.VIDEO)}
                    </Text>
                  </View>
                ) : null}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onRemove(i)}
                  style={styles.mediaRemoveButton}
                  disabled={disabled}
                  hitSlop={styles.hitSlop}
                >
                  <Image
                    source={ICONS.REMOVE_MODAL}
                    resizeMode="contain"
                    style={styles.mediaRemoveIcon}
                  />
                </TouchableOpacity>
              </View>
            );
          })}

          {selectedMedia.length < MAX_MEDIA_COUNT ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onAddPress}
              style={styles.addMediaBox}
              disabled={disabled}
            >
              <Image
                source={ICONS.IMAGE_SELECTION_MODAL}
                resizeMode="contain"
                style={styles.addMediaIcon}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.mediaHint}>{t(i18nKeys.TEXTS.MEDIA_HINT)}</Text>
    </View>
  );
});

const Postdeal = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();

  const insets = useSafeAreaInsets();
  const masterData = useSelector(s => s.auth.masterDetails?.response);
  const profile = useSelector(s => {
    const p = s.profile.getProfileRes;
    return p?.response?.data ?? p?.response;
  });
  const postDealRes = useSelector(s => s.business.postDealRes);
  const district = profile?.districts?.[0];
  const districtCode = district?.district_code ?? '-';
  const businessPageId = route?.params?.businessPageId;

  const categoryOptions = useMemo(
    () =>
      (masterData?.categories ?? [])
        .filter(category => category?.category_type === 'business')
        .map(category => ({
          id: Number(category.id),
          label: category.category_title,
        })),
    [masterData?.categories],
  );
  const categoryData = useMemo(
    () => categoryOptions.map(c => ({ ...c, value: String(c.id) })),
    [categoryOptions],
  );
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [datePickerField, setDatePickerField] = useState(null);
  const [isDistrictFixed, setIsDistrictFixed] = useState(true);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSelectingMedia, setIsSelectingMedia] = useState(false);
  const mediaSelectionInProgressRef = useRef(false);
  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    if (!postDealRes || postDealRes.status === CONST.RESPONSES.NULL) {
      return;
    }

    if (postDealRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(
        postDealRes.response?.message || 'Unable to create deal.',
        2500,
      );
    }
    dispatch(clearPostDeal());
  }, [dispatch, postDealRes]);

  const clearError = useCallback(key => {
    setErrors(prev => (prev[key] ? { ...prev, [key]: '' } : prev));
  }, []);

  const handleTitleChange = useCallback(
    val => {
      setTitle(val);
      clearError('title');
    },
    [clearError],
  );

  const handleDescriptionChange = useCallback(
    val => {
      setDescription(val);
      clearError('description');
    },
    [clearError],
  );

  const handleCategoryChange = useCallback(
    item => {
      setSelectedCategory({ id: item.id, label: item.label });
      clearError('category');
    },
    [clearError],
  );

  const handlePhotoPress = useCallback(() => {
    Keyboard.dismiss();
    if (selectedMedia.length >= MAX_MEDIA_COUNT) {
      ToastMessage.error(t(i18nKeys.ERROR.MAX_MEDIA), 2500);
      return;
    }
    setImagePickerVisible(true);
  }, [selectedMedia.length]);

  const handleRemoveMedia = useCallback(index => {
    setSelectedMedia(current =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }, []);

  const openDatePicker = useCallback(
    field => {
      Keyboard.dismiss();
      if (field === 'end' && !startDate) {
        setErrors(prev => ({
          ...prev,
          startDate: 'Please select a start date first.',
        }));
        return;
      }
      setDatePickerField(field);
    },
    [startDate],
  );

  const closeDatePicker = useCallback(() => setDatePickerField(null), []);

  const handleDateConfirm = useCallback(
    date => {
      if (datePickerField === 'start') {
        setStartDate(date);
        if (endDate && endDate < date) setEndDate(null);
        clearError('startDate');
      } else {
        setEndDate(date);
        clearError('endDate');
      }
      setDatePickerField(null);
    },
    [clearError, datePickerField, endDate],
  );

  const addPickedMedia = useCallback(
    async picker => {
      const remainingSlots = MAX_MEDIA_COUNT - selectedMedia.length;
      if (remainingSlots <= 0 || mediaSelectionInProgressRef.current) {
        if (remainingSlots <= 0) {
          ToastMessage.error(t(i18nKeys.ERROR.MAX_MEDIA), 2500);
        }
        return;
      }

      mediaSelectionInProgressRef.current = true;
      setIsSelectingMedia(true);
      try {
        const pickedMedia = await picker({ remainingSlots });
        if (!Array.isArray(pickedMedia) || pickedMedia.length === 0) return;

        // One thumbnail at a time: several large videos decoded in parallel
        // can spike memory.
        const mediaWithThumbnails = [];
        for (const item of pickedMedia) {
          if (!isVideoMedia(item)) {
            mediaWithThumbnails.push(item);
            continue;
          }
          try {
            const thumbnail = await createThumbnail({
              url: item.uri,
              timeStamp: 1000,
              format: 'jpeg',
            });
            const thumbnailPath = thumbnail?.path;
            mediaWithThumbnails.push(
              thumbnailPath
                ? {
                    ...item,
                    thumbnailUri: thumbnailPath.startsWith('file://')
                      ? thumbnailPath
                      : `file://${thumbnailPath}`,
                  }
                : item,
            );
          } catch (error) {
            console.log('Deal video thumbnail error:', error);
            mediaWithThumbnails.push(item);
          }
        }

        setSelectedMedia(current =>
          [...current, ...mediaWithThumbnails].slice(0, MAX_MEDIA_COUNT),
        );
      } finally {
        mediaSelectionInProgressRef.current = false;
        setIsSelectingMedia(false);
      }
    },
    [selectedMedia.length],
  );

  const handleOpenCamera = useCallback(
    () => addPickedMedia(pickFromCamera),
    [addPickedMedia],
  );

  const handleOpenVideoCamera = useCallback(
    () => addPickedMedia(cameraVideo),
    [addPickedMedia],
  );

  const handleOpenGallery = useCallback(
    () => addPickedMedia(pickFromGallery),
    [addPickedMedia],
  );

  const handleCloseImagePicker = useCallback(
    () => setImagePickerVisible(false),
    [],
  );

  const handleToggleDistrict = useCallback(
    () => setIsDistrictFixed(value => !value),
    [],
  );

  const handlePublish = useCallback(() => {
    if (isSubmitting || isSelectingMedia) return;
    Keyboard.dismiss();

    if (!businessPageId) {
      ToastMessage.error('Business information is unavailable.', 2500);
      return;
    }
    if (!district?.id || !district?.district_code) {
      ToastMessage.error('Your district is unavailable.', 2500);
      return;
    }

    const validStartDate =
      startDate && !Number.isNaN(new Date(startDate).getTime());
    const validEndDate = endDate && !Number.isNaN(new Date(endDate).getTime());
    const endBeforeStart =
      validStartDate &&
      validEndDate &&
      new Date(endDate).getTime() < new Date(startDate).getTime();

    const nextErrors = {
      title: title.trim() ? '' : 'Please enter a deal title.',
      category: selectedCategory ? '' : 'Please select a category.',
      description: description.trim() ? '' : 'Please enter a description.',
      startDate: validStartDate ? '' : 'Please select a start date.',
      endDate: endBeforeStart
        ? 'End date must be on or after the start date.'
        : validEndDate
        ? ''
        : 'Please select an end date.',
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSubmitting(true);

    const localDealId = `local-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const localDeal = {
      local_id: localDealId,
      id: localDealId,
      business_page_id: businessPageId,
      category_id: selectedCategory.id,
      title: title.trim(),
      description: description.trim(),
      created_at: new Date().toISOString(),
      start_date: formatApiDateTime(startDate),
      end_date: formatApiDateTime(endDate),
      is_local_deal: isDistrictFixed ? 'true' : 'false',
      is_pending: true,
      total_likes: 0,
      total_comments: 0,
      is_liked: 0,
      user_id: profile?.id,
      user_details: {
        id: profile?.id,
        full_name: profile?.full_name ?? 'You',
        profile_image: profile?.profile_image,
      },
      districts: [district],
      post_medias: selectedMedia.map(item => ({
        media_type: isVideoMedia(item) ? 2 : 1,
        media: item?.thumbnailUri ?? item?.uri,
        media_url: item?.uri,
        thumbnail_image: item?.thumbnailUri ?? item?.uri,
      })),
    };
    const requestPayload = {
      business_page_id: businessPageId,
      category_id: selectedCategory.id,
      title: title.trim(),
      description: description.trim(),
      start_date: formatApiDateTime(startDate),
      end_date: formatApiDateTime(endDate),
      is_local_deal: isDistrictFixed ? 'true' : 'false',
      district_ids: [district.id],
    };

    dispatch(addLocalBusinessDeal(localDeal));
    dispatch(clearPostDeal());

    const publishDeal = async () => {
      try {
        const mediaFiles = await preparePostMediaFiles(
          selectedMedia,
          masterData,
        );

        dispatch(
          postDealRequest({
            localDealId,
            payload: { ...requestPayload, media_files: mediaFiles },
          }),
        );
      } catch (error) {
        dispatch(
          postDealFailed({
            localDealId,
            message: error?.message || 'Unable to create deal.',
          }),
        );
      }
    };
    publishDeal();
    navigation.goBack();
  }, [
    businessPageId,
    description,
    dispatch,
    district,
    endDate,
    isDistrictFixed,
    isSubmitting,
    isSelectingMedia,
    masterData,
    navigation,
    profile,
    selectedCategory,
    selectedMedia,
    startDate,
    title,
  ]);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, METRICS.ms(10)),
          paddingBottom: Math.max(insets.bottom, METRICS.ms(14)),
        },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      >
        <View style={styles.titleBlock}>
          <TitleHeader
            title={t(i18nKeys.HEADERS.LOCAL_DEAL)}
            disabled={isSubmitting}
          />
          <Text style={styles.headerSubtitle}>
            {t(i18nKeys.TEXTS.LOCAL_SUB)}
          </Text>
        </View>

        <AdaptiveScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <MediaPicker
            selectedMedia={selectedMedia}
            disabled={isSubmitting || isSelectingMedia}
            onAddPress={handlePhotoPress}
            onRemove={handleRemoveMedia}
          />

          <Input
            label={t(i18nKeys.LABELS.TITLE)}
            value={title}
            onChangeText={handleTitleChange}
            placeholder={t(i18nKeys.PLACEHOLDERS.TITLE)}
            error={Boolean(errors.title)}
            erroMessage={errors.title}
            errorTextStyles={styles.errorText}
            labelStyles={styles.dealInputLabel}
            containerStyles={styles.dealInputContainer}
            wrapperStyles={styles.dealInputWrapper}
            inputUnderlineStyles={styles.dealInputUnderline}
            inputStyles={styles.dealInputText}
            returnKeyType="next"
            autocapitalize="sentences"
            editable={!isSubmitting}
          />

          <View style={styles.sectionBlock}>
            <DropdownInput
              label={t(i18nKeys.LABELS.CATEGORY)}
              placeholder={t(i18nKeys.PLACEHOLDERS.CATEGORY)}
              data={categoryData}
              value={selectedCategory ? String(selectedCategory.id) : null}
              onChange={handleCategoryChange}
              error={!!errors.category}
              errorMessage={errors.category}
            />
          </View>

          <Input
            label={t(i18nKeys.TEXTS.DESCRIPTION)}
            value={description}
            onChangeText={handleDescriptionChange}
            placeholder=""
            multiline
            numberOfLines={3}
            error={Boolean(errors.description)}
            erroMessage={errors.description}
            errorTextStyles={styles.errorText}
            labelStyles={styles.dealInputLabel}
            containerStyles={styles.dealInputContainer}
            wrapperStyles={styles.dealDescriptionWrapper}
            inputUnderlineStyles={styles.dealDescriptionUnderline}
            inputStyles={styles.dealDescriptionText}
            autocapitalize="sentences"
            autoCorrect
            editable={!isSubmitting}
          />

          <View style={styles.datePairRow}>
            <View style={styles.dateColumn}>
              <Text style={styles.fieldLabel}>
                {t(i18nKeys.LABELS.DEAL_START)}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openDatePicker('start')}
                style={[
                  styles.underlineRow,
                  errors.startDate && styles.underlineError,
                ]}
                disabled={isSubmitting}
              >
                <Text style={styles.underlineRowText} numberOfLines={1}>
                  {formatDateLabel(startDate)}
                </Text>
                <Image
                  source={ICONS.CALENDAR}
                  resizeMode="contain"
                  style={styles.calendarIcon}
                />
              </TouchableOpacity>
              {errors.startDate ? (
                <Text style={styles.errorText}>{errors.startDate}</Text>
              ) : null}
            </View>

            <View style={styles.dateColumn}>
              <Text style={styles.fieldLabel}>
                {t(i18nKeys.LABELS.DEAL_END)}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openDatePicker('end')}
                style={[
                  styles.underlineRow,
                  errors.endDate && styles.underlineError,
                ]}
                disabled={isSubmitting}
              >
                <Text style={styles.underlineRowText} numberOfLines={1}>
                  {formatDateLabel(endDate)}
                </Text>
                <Image
                  source={ICONS.CALENDAR}
                  resizeMode="contain"
                  style={styles.calendarIcon}
                />
              </TouchableOpacity>
              {errors.endDate ? (
                <Text style={styles.errorText}>{errors.endDate}</Text>
              ) : null}
            </View>
          </View>

          {/* District */}
          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{t(i18nKeys.LABELS.DISTRICT)}</Text>
            <View style={styles.districtRow}>
              <View style={styles.districtLeft}>
                <Text style={styles.districtCode}>{districtCode}</Text>
                <Text style={styles.districtFixedText}>
                  {isDistrictFixed
                    ? t(i18nKeys.LABELS.FIXED)
                    : t(i18nKeys.LABELS.FLEXIBLE)}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleToggleDistrict}
                hitSlop={styles.hitSlop}
                style={styles.districtToggle}
                disabled={isSubmitting}
              >
                <Image
                  source={isDistrictFixed ? ICONS.TOGGLE_ON : ICONS.TOGGLE_OFF}
                  resizeMode="contain"
                  style={styles.districtToggleIcon}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.districtHelperText}>
              {isDistrictFixed
                ? t(i18nKeys.TEXTS.DEALS_DISCLAIMER_2)
                : t(i18nKeys.TEXTS.DEALS_FLEX_DISCLAIMER_2)}
            </Text>
          </View>
        </AdaptiveScrollView>
      </KeyboardAvoidingView>

      <View style={styles.bottomBar}>
        <Text style={styles.policyText}>
          {t(i18nKeys.TEXTS.DEALS_DISCLAIMER_1)}
        </Text>

        <Button
          title={
            isSubmitting
              ? t(i18nKeys.BUTTONS.PUBLISHING)
              : t(i18nKeys.BUTTONS.PUBLISH)
          }
          onPress={handlePublish}
          loading={isSubmitting}
          disabled={isSubmitting || isSelectingMedia}
          style={styles.publishButton}
        />
      </View>

      <ImagePickerModal
        visible={imagePickerVisible}
        onClose={handleCloseImagePicker}
        onCameraPress={handleOpenCamera}
        onCameraVideoPress={handleOpenVideoCamera}
        onGalleryPress={handleOpenGallery}
      />
      <CalendarModal
        visible={Boolean(datePickerField)}
        field={datePickerField ?? 'start'}
        initialDate={datePickerField === 'end' ? endDate : startDate}
        onClose={closeDatePicker}
        onConfirm={handleDateConfirm}
        minDate={datePickerField === 'end' ? startDate : today}
      />
    </View>
  );
};

export default Postdeal;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  titleBlock: {
    paddingHorizontal: METRICS.ms(30),
    marginTop: METRICS.s(10),
  },
  scrollContent: {
    paddingHorizontal: METRICS.ms(30),
    paddingTop: METRICS.ms(4),
    paddingBottom: METRICS.ms(18),
  },
  headerSubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    marginBottom: METRICS.ms(10),
  },
  sectionBlock: {
    marginBottom: METRICS.ms(36),
  },
  photoSection: {
    marginBottom: METRICS.ms(24),
  },
  photoLabelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: METRICS.ms(9),
  },
  fieldLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_MUTED_LIGHT,
  },
  dealInputContainer: {
    marginBottom: METRICS.ms(36),
  },
  dealInputLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_MUTED_LIGHT,
    marginBottom: METRICS.ms(4),
  },
  dealInputWrapper: {
    flex: 1,
    height: METRICS.s(48),
    alignItems: 'stretch',
  },
  dealInputUnderline: {
    marginLeft: 0,
    paddingBottom: 0,
    borderBottomColor: COLORS.BORDER,
    alignItems: 'stretch',
  },
  dealInputText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    paddingTop: METRICS.ms(5),
  },
  dealDescriptionWrapper: {
    flex: 1,
    //height: 'auto',
    minHeight: METRICS.s(48),
    alignItems: 'stretch',
  },
  dealDescriptionUnderline: {
    height: 'auto',
    minHeight: METRICS.s(48),
    marginLeft: 0,
    paddingBottom: 0,
    borderBottomColor: COLORS.BORDER,
    alignItems: 'stretch',
  },
  dealDescriptionText: {
    height: 'auto',
    minHeight: METRICS.s(48),
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    paddingTop: METRICS.ms(5),
  },
  photoOptionalText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    marginLeft: METRICS.ms(2),
  },
  photoHintText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  photoDropzone: {
    height: METRICS.s(168),
    borderRadius: METRICS.ms(16),
    //overflow: 'hidden',
    marginBottom: METRICS.ms(8),
  },
  photoPickerTouch: {
    flex: 1,
  },
  addPhotoBg: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  addPhotoIcon: {
    width: METRICS.s(32),
    height: METRICS.s(32),
    marginBottom: METRICS.ms(2),
  },
  addPhotoText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
    lineHeight: METRICS.ms(18),
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: METRICS.ms(8),
  },
  mediaThumbWrapper: {
    position: 'relative',
    width: METRICS.s(50),
    height: METRICS.s(50),
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(10),
  },
  videoPreviewFallback: {
    flex: 1,
    borderRadius: METRICS.ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.TEXT_DARK,
  },
  videoPreviewText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  videoBadge: {
    position: 'absolute',
    bottom: METRICS.ms(4),
    left: METRICS.ms(4),
    borderRadius: METRICS.ms(4),
    paddingHorizontal: METRICS.ms(4),
    paddingVertical: METRICS.ms(2),
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  videoBadgeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs8,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  mediaRemoveButton: {
    position: 'absolute',
    top: METRICS.ms(-5),
    right: METRICS.ms(-6),
    zIndex: 1,
    width: METRICS.s(15),
    height: METRICS.s(15),
  },
  mediaRemoveIcon: {
    width: '100%',
    height: '100%',
  },
  addMediaBox: {
    width: METRICS.s(50),
    height: METRICS.s(50),
    borderRadius: METRICS.ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMediaIcon: {
    width: '100%',
    height: '100%',
  },
  mediaHint: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.s(4),
  },
  underlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    paddingTop: METRICS.ms(7),
    paddingBottom: METRICS.ms(9),
    minHeight: METRICS.s(44),
  },
  underlineRowText: {
    flex: 1,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    paddingRight: METRICS.ms(8),
  },
  placeholderText: {
    color: COLORS.TEXT_MUTED,
  },
  chevronText: {
    fontSize: METRICS.ms(20),
    lineHeight: METRICS.ms(22),
    color: COLORS.TEXT_DARK,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  calendarIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    paddingHorizontal: METRICS.ms(2),
    paddingBottom: METRICS.ms(2),
  },
  underlineError: {
    borderBottomColor: COLORS.RED,
  },
  errorText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.RED,
    marginTop: METRICS.ms(4),
  },
  categoryDropdownList: {
    marginTop: METRICS.ms(6),
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(10),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    overflow: 'hidden',
  },
  categoryOptionItem: {
    paddingVertical: METRICS.ms(10),
    paddingHorizontal: METRICS.ms(14),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.LIGHT_BLUE_05,
  },
  categoryOptionActive: {
    backgroundColor: COLORS.LIGHT_BLUE_05,
  },
  categoryOptionLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
  },
  categoryOptionLabelActive: {
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  datePairRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: METRICS.ms(14),
    marginBottom: METRICS.ms(36),
  },
  dateColumn: {
    flex: 1,
  },
  districtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    paddingTop: METRICS.ms(6),
    paddingBottom: METRICS.ms(8),
  },
  districtLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: METRICS.ms(8),
  },
  districtToggle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  districtToggleIcon: {
    width: METRICS.s(40),
    height: METRICS.s(18),
  },
  districtCode: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  districtFixedText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  districtHelperText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_PRIMARY,
    marginTop: METRICS.ms(6),
  },
  bottomBar: {
    paddingHorizontal: METRICS.ms(30),
    paddingTop: METRICS.ms(8),
  },
  policyText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_PRIMARY,
    textAlign: 'center',
    marginBottom: METRICS.ms(10),
  },
  publishButton: {
    width: '80%',
    height: METRICS.s(50),
    minHeight: METRICS.s(50),
    borderRadius: METRICS.ms(16),
    alignSelf: 'center',
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
  },
  photoRemoveButton: {
    position: 'absolute',
    top: METRICS.ms(-5),
    right: METRICS.ms(-6),
    zIndex: 1,
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  photoRemoveIcon: {
    width: '100%',
    height: '100%',
  },
});
