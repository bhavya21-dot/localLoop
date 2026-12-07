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
import React, { useCallback, useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { ICONS, IMAGES } from '../../../Config';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import {
  AdaptiveScrollView,
  Button,
  Input,
  TitleHeader,
} from '../../../Components/Common';
import { ImagePickerModal, CalendarModal } from '../../../Components/Modals';
import { getBusinessDealsReq } from '../../../Redux/Slices/BusinessSlice';
import { masterDetailsReq } from '../../../Redux/Slices/AuthSlice';
import { getProfileRequest } from '../../../Redux/Slices/ProfileSlice';
import { ApiService } from '../../../Redux/APIs/Apis';
import {
  ToastMessage,
  uploadImage,
  formatApiDate,
  formatDateLabel,
} from '../../../Helpers';

const Postdeal = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();
  const CATEGORIES = [
    { id: 1, label: 'Food & Dining' },
    { id: 2, label: 'Shopping & Retail' },
    { id: 3, label: 'Health & Wellness' },
    { id: 4, label: 'Home & Services' },
    { id: 5, label: 'Entertainment' },
  ];

  const insets = useSafeAreaInsets();
  const { masterDetails } = useSelector(state => state.auth);
  const { getProfileRes } = useSelector(state => state.profile);
  const masterData = masterDetails?.response;
  const profile = getProfileRes?.response?.data ?? getProfileRes?.response;
  const district = profile?.districts?.[0];
  const districtCode = district?.district_code ?? '-';
  const businessPageId = route?.params?.businessPageId;

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [datePickerField, setDatePickerField] = useState(null);
  const [isDistrictFixed, setIsDistrictFixed] = useState(true);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const photoUri = selectedImage?.path ?? null;

  const today = new Date();

  useEffect(() => {
    if (!masterDetails) {
      dispatch(masterDetailsReq());
    }
  }, [dispatch, masterDetails]);

  useEffect(() => {
    if (!getProfileRes) {
      dispatch(getProfileRequest());
    }
  }, [dispatch, getProfileRes]);

  const clearError = useCallback(key => {
    setErrors(prev => (prev[key] ? { ...prev, [key]: '' } : prev));
  }, []);

  const handlePhotoPress = useCallback(() => {
    Keyboard.dismiss();
    setImagePickerVisible(true);
  }, []);

  const handleCategoryRowPress = useCallback(() => {
    Keyboard.dismiss();
    setCategoryMenuOpen(prev => !prev);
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

  const pickDealImage = useCallback(async picker => {
    try {
      const image = await picker({
        width: 1200,
        height: 1200,
        cropping: true,
        compressImageQuality: 0.8,
        mediaType: 'photo',
      });
      setSelectedImage(image);
    } catch (error) {
      if (
        error?.code !== 'E_PICKER_CANCELLED' &&
        error?.code !== 'E_CAMERA_CANCELLED'
      ) {
        ToastMessage.error(
          error?.message || 'Unable to select a deal photo.',
          2500,
        );
      }
    }
  }, []);

  const handleOpenCamera = useCallback(
    () => pickDealImage(ImageCropPicker.openCamera),
    [pickDealImage],
  );

  const handleOpenGallery = useCallback(
    () => pickDealImage(ImageCropPicker.openPicker),
    [pickDealImage],
  );

  const handlePublish = useCallback(async () => {
    if (isSubmitting) return;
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
    try {
      const dealImage = selectedImage
        ? await uploadImage({
            image: selectedImage,
            folder: 'post_media',
            config: masterData?.config,
            media: masterData?.mediaBaseUrl,
          })
        : undefined;

      const response = await ApiService.postBusinessDeal({
        business_page_id: businessPageId,
        title: title.trim(),
        category_id: selectedCategory.id,
        category_name: selectedCategory.label,
        description: description.trim(),
        start_date: formatApiDate(startDate),
        end_date: formatApiDate(endDate),
        district_id: district?.id,
        district_code: district?.district_code,
        is_district_fixed: isDistrictFixed,
        ...(dealImage ? { deal_image: dealImage } : {}),
      });

      if (
        !response ||
        response?.success === false ||
        response?.status === 'FAILED'
      ) {
        throw new Error(response?.message || 'Unable to publish this deal.');
      }

      dispatch(
        getBusinessDealsReq({
          business_page_id: businessPageId,
          page: '1',
        }),
      );
      ToastMessage.success(
        response?.message || 'Deal published successfully.',
        2500,
      );
      navigation.goBack();
    } catch (error) {
      ToastMessage.error(
        error?.response?.data?.message ||
          error?.message ||
          'Unable to publish this deal.',
        2500,
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    businessPageId,
    description,
    dispatch,
    district,
    endDate,
    isDistrictFixed,
    isSubmitting,
    masterData,
    navigation,
    selectedCategory,
    selectedImage,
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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <AdaptiveScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <TitleHeader title="Create a Local Post" />
            <Text style={styles.headerSubtitle}>
              Visible only to locals in your district
            </Text>
          </View>

          <View style={[styles.sectionBlock, styles.photoSection]}>
            <View style={styles.photoLabelRow}>
              <Text style={styles.fieldLabel}>Photo</Text>
              <Text style={styles.photoOptionalText}>(Optional)</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePhotoPress}
              style={styles.photoDropzone}
              accessibilityRole="button"
              accessibilityLabel={
                photoUri ? 'Change deal photo' : 'Add deal photo'
              }
            >
              <ImageBackground
                source={IMAGES.ADD_PHOTO_BG}
                resizeMode="cover"
                style={styles.addPhotoBg}
              >
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    resizeMode="cover"
                    style={styles.photoPreviewImage}
                  />
                ) : (
                  <>
                    <Image
                      source={ICONS.ADD_PHOTO}
                      resizeMode="contain"
                      style={styles.addPhotoIcon}
                    />
                    <Text style={styles.addPhotoText}>Add Photo</Text>
                    <Text style={styles.photoHintText}>
                      Optional - Deals with photos perform better
                    </Text>
                  </>
                )}
              </ImageBackground>
            </TouchableOpacity>
          </View>

          <Input
            label="Title"
            value={title}
            onChangeText={val => {
              setTitle(val);
              clearError('title');
            }}
            placeholder=""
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
          />

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>Category</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleCategoryRowPress}
              style={[
                styles.underlineRow,
                errors.category && styles.underlineError,
              ]}
            >
              <Text
                style={[
                  styles.underlineRowText,
                  !selectedCategory && styles.placeholderText,
                ]}
                numberOfLines={1}
              >
                {selectedCategory ? selectedCategory.label : ''}
              </Text>
              <Text style={styles.chevronText}>›</Text>
            </TouchableOpacity>
            {errors.category ? (
              <Text style={styles.errorText}>{errors.category}</Text>
            ) : null}

            {categoryMenuOpen ? (
              <View style={styles.categoryDropdownList}>
                {CATEGORIES.map(cat => {
                  const active = selectedCategory?.id === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      activeOpacity={0.75}
                      onPress={() => {
                        setSelectedCategory(cat);
                        setCategoryMenuOpen(false);
                        clearError('category');
                      }}
                      style={[
                        styles.categoryOptionItem,
                        active && styles.categoryOptionActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryOptionLabel,
                          active && styles.categoryOptionLabelActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </View>

          <Input
            label="Description"
            value={description}
            onChangeText={val => {
              setDescription(val);
              clearError('description');
            }}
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
          />

          <View style={styles.datePairRow}>
            <View style={styles.dateColumn}>
              <Text style={styles.fieldLabel}>Deal Start Date</Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openDatePicker('start')}
                style={[
                  styles.underlineRow,
                  errors.startDate && styles.underlineError,
                ]}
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
              <Text style={styles.fieldLabel}>Deal End Date</Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openDatePicker('end')}
                style={[
                  styles.underlineRow,
                  errors.endDate && styles.underlineError,
                ]}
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
            <Text style={styles.fieldLabel}>District</Text>
            <View style={styles.districtRow}>
              <View style={styles.districtLeft}>
                <Text style={styles.districtCode}>{districtCode}</Text>
                <Text style={styles.districtFixedText}>
                  {isDistrictFixed ? 'Fixed' : 'Flexible'}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsDistrictFixed(value => !value)}
                accessibilityRole="switch"
                accessibilityLabel="Keep deal in this district"
                accessibilityState={{ checked: isDistrictFixed }}
                hitSlop={8}
                style={styles.districtToggle}
              >
                <Image
                  source={isDistrictFixed ? ICONS.TOGGLE_ON : ICONS.TOGGLE_OFF}
                  resizeMode="contain"
                  style={styles.districtToggleIcon}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.districtHelperText}>
              Deals stay local to keep them relevant.
            </Text>
          </View>
        </AdaptiveScrollView>

        <View style={styles.bottomBar}>
          <Text style={styles.policyText}>
            No Spam. No external links. Local deals only.
          </Text>

          <Button
            title={isSubmitting ? 'Publishing...' : 'Publish Deal'}
            onPress={handlePublish}
            loading={isSubmitting}
            disabled={isSubmitting}
            style={styles.publishButton}
          />
        </View>
      </KeyboardAvoidingView>
      <ImagePickerModal
        visible={imagePickerVisible}
        onClose={() => setImagePickerVisible(false)}
        onCameraPress={handleOpenCamera}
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
  scrollContent: {
    paddingHorizontal: METRICS.ms(30),
    paddingTop: METRICS.ms(4),
    paddingBottom: METRICS.ms(18),
  },
  header: {
    //paddingHorizontal: METRICS.s(20),
  },
  backButton: {
    width: METRICS.s(26),
    height: METRICS.s(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    width: METRICS.s(18),
    height: METRICS.s(18),
    tintColor: COLORS.TEXT_DARK,
  },
  headerTitles: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    lineHeight: METRICS.ms(32),
  },
  headerSubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    marginBottom: METRICS.ms(10),
  },
  headerRightSpacer: {
    width: METRICS.s(26),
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
    paddingBottom: METRICS.ms(9),
  },
  dealDescriptionWrapper: {
    flex: 1,
    height: 'auto',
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
    paddingBottom: METRICS.ms(9),
    textAlignVertical: 'top',
  },
  addPhotoBg: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoOptionalText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    marginLeft: METRICS.ms(2),
  },
  photoDropzone: {
    height: METRICS.s(168),
    borderRadius: METRICS.ms(16),
    overflow: 'hidden',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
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
  photoHintText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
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
  publishButtonText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  calendarModal: {
    width: '100%',
    maxWidth: METRICS.s(380),
    paddingHorizontal: METRICS.ms(18),
    paddingTop: METRICS.ms(20),
    paddingBottom: METRICS.ms(16),
    borderRadius: METRICS.ms(18),
    backgroundColor: COLORS.WHITE,
  },
  calendarTitle: {
    marginBottom: METRICS.ms(12),
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  calendarMonthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: METRICS.ms(10),
  },
  calendarMonthButton: {
    width: METRICS.s(38),
    height: METRICS.s(38),
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarMonthArrow: {
    color: COLORS.PRIMARY,
    fontSize: METRICS.ms(28),
    lineHeight: METRICS.ms(32),
  },
  calendarMonthLabel: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarWeekday: {
    width: '14.2857%',
    height: METRICS.s(34),
    color: COLORS.TEXT_MUTED,
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  calendarDayCell: {
    width: '14.2857%',
    height: METRICS.s(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDayCircle: {
    width: METRICS.s(34),
    height: METRICS.s(34),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: METRICS.s(17),
  },
  calendarSelectedDay: {
    backgroundColor: COLORS.PRIMARY,
  },
  calendarDayText: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
  },
  calendarSelectedDayText: {
    color: COLORS.WHITE,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  calendarActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: METRICS.ms(16),
  },
  calendarCancelButton: {
    minWidth: METRICS.s(76),
    minHeight: METRICS.s(42),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: METRICS.ms(10),
  },
  calendarCancelText: {
    color: COLORS.TEXT_MUTED,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  calendarConfirmButton: {
    minWidth: METRICS.s(92),
    minHeight: METRICS.s(42),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(14),
    borderRadius: METRICS.ms(12),
    backgroundColor: COLORS.PRIMARY,
  },
  calendarConfirmDisabled: {
    opacity: 0.45,
  },
});
