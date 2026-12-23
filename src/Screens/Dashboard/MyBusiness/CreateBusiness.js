import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  DropdownInput,
  Input,
  TitleHeader,
} from '../../../Components/Common';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS } from '../../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import {
  goBack,
  navigate,
  ToastMessage,
  uploadImage,
  validatePhone,
} from '../../../Helpers';
import ImageCropPicker from 'react-native-image-crop-picker';
import { ImagePickerModal, SuccessModal } from '../../../Components/Modals';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearUpdateBusinessRes,
  clearCreateBusinessRes,
  createBusinessRequest,
  updateBusinessReq,
} from '../../../Redux/Slices/BusinessSlice';
import Geolocation from '@react-native-community/geolocation';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

const DISTRICTS = [
  { label: 'M9', value: 'M9', id: 1 },
  { label: 'Central', value: 'Central', id: 2 },
  { label: 'North', value: 'North', id: 3 },
  { label: 'South', value: 'South', id: 4 },
];

const DEFAULT_COORDS = {
  latitude: 21.20094,
  longitude: 72.77606,
};

const getBusinessImageUri = (imageName, mediaBaseUrl) => {
  const name = String(imageName ?? '').trim();
  if (!name || name === 'null') return null;
  if (/^(https?:\/\/|file:\/\/|content:\/\/)/i.test(name)) return name;

  const baseUrl = mediaBaseUrl?.baseUrl;
  if (!baseUrl) return null;

  const folder = mediaBaseUrl?.business_logo || 'business-logo';
  const path = name.replace(/^\/+/, '');
  const key =
    path.includes('/') || path.startsWith(`${folder}/`)
      ? path
      : `${folder}/${path}`;
  return `${baseUrl.replace(/\/+$/, '')}/${key}`;
};

const CreateBusiness = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const createBusinessRes = useSelector(s => s.business.createBusinessRes);
  const updateBusinessRes = useSelector(s => s.business.updateBusinessRes);
  const masterDetails = useSelector(state => state.auth.masterDetails);
  const masterData = masterDetails?.response;
  const business = route?.params?.business;
  const isEditing = Boolean(business?.id);
  const businessTypeOptions = useMemo(() => {
    const categories = masterData?.categories
      ?.filter(category => category?.category_type === 'business')
      .map(category => ({
        label: category.category_title,
        value: String(category.id),
        id: Number(category.id),
      }));
    const options = categories ?? [];
    const categoryId =
      business?.business_category_id ?? business?.business_category?.id;
    if (
      categoryId == null ||
      options.some(option => String(option.id) === String(categoryId))
    ) {
      return options;
    }

    return [
      ...options,
      {
        label:
          business?.business_category?.category_title ||
          business?.category?.category_title ||
          `Category ${categoryId}`,
        value: String(categoryId),
        id: Number(categoryId),
      },
    ];
  }, [business, masterData?.categories]);
  const districtOptions = useMemo(() => {
    const options = [...DISTRICTS];
    for (const existingDistrict of business?.districts ?? []) {
      const value = String(
        existingDistrict?.id ??
          existingDistrict?.district_code ??
          existingDistrict?.district ??
          '',
      );
      if (value && !options.some(option => String(option.value) === value)) {
        options.push({
          label:
            existingDistrict?.district_code ||
            existingDistrict?.district ||
            value,
          value,
          id: existingDistrict?.id ?? value,
        });
      }
    }
    const existingDistrictId = String(
      business?.district_ids?.split?.(',')?.[0] ?? '',
    ).trim();
    if (
      existingDistrictId &&
      !options.some(option => String(option.value) === existingDistrictId)
    ) {
      options.push({
        label: existingDistrictId,
        value: existingDistrictId,
        id: existingDistrictId,
      });
    }
    return options;
  }, [business]);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const descriptionRef = useRef(null);
  const addressRef = useRef(null);
  const coordsRef = useRef(DEFAULT_COORDS);
  const isSubmittingRef = useRef(false);
  const prefilledRef = useRef(false);
  const scrollRef = useRef(null);
  const scrollYRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const descriptionWrapRef = useRef(null);
  const addressWrapRef = useRef(null);

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState(null);
  const [callingCode, setCallingCode] = useState('91');
  const [countryCode, setCountryCode] = useState('IN');
  const [currentCoords, setCurrentCoords] = useState(DEFAULT_COORDS);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [profileUrl, setProfileUrl] = useState(null);

  const imageSource = profileUrl
    ? { uri: profileUrl }
    : ICONS.STORE_PLACEHOLDER;

  const keepVisible = useCallback(wrapRef => {
    const keyboardHeight = keyboardHeightRef.current;
    if (Platform.OS !== 'ios' || !keyboardHeight) return;

    wrapRef.current?.measureInWindow((x, y, w, h) => {
      const keyboardTop = METRICS.screenHeight - keyboardHeight;
      const overlap = y + h + 40 - keyboardTop;
      if (overlap > 0) {
        scrollRef.current?.scrollTo({
          y: scrollYRef.current + overlap,
          animated: true,
        });
      }
    });
  }, []);

  const scrollFocusedIntoView = useCallback(() => {
    if (addressRef.current?.isFocused?.()) {
      keepVisible(addressWrapRef);
    } else if (descriptionRef.current?.isFocused?.()) {
      keepVisible(descriptionWrapRef);
    }
  }, [keepVisible]);

  useEffect(() => {
    if (Platform.OS !== 'ios') return undefined;
    const willShow = Keyboard.addListener('keyboardWillShow', e => {
      keyboardHeightRef.current = e?.endCoordinates?.height ?? 0;
    });
    const didShow = Keyboard.addListener('keyboardDidShow', e => {
      keyboardHeightRef.current =
        e?.endCoordinates?.height ?? keyboardHeightRef.current;
      scrollFocusedIntoView();
    });
    const willHide = Keyboard.addListener('keyboardWillHide', () => {
      keyboardHeightRef.current = 0;
    });
    return () => {
      willShow.remove();
      didShow.remove();
      willHide.remove();
    };
  }, [scrollFocusedIntoView]);

  const fetchCurrentLocation = useCallback(
    // async ({ showDeniedToast = false } = {}) => {
    async () => {
      /* try {
        if (Platform.OS === 'android') {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          );

          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            if (showDeniedToast) {
              ToastMessage.info(t(i18nKeys.TOAST.LOCATION_PERMISSION), 3500);
            }
            return coordsRef.current;
          }
        }

        const requestPosition = options =>
          new Promise(resolve => {
            Geolocation.getCurrentPosition(
              position => {
                const latitude = Number(position?.coords?.latitude);
                const longitude = Number(position?.coords?.longitude);
                if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                  resolve(null);
                  return;
                }

                const coords = { latitude, longitude };
                coordsRef.current = coords;
                setCurrentCoords(coords);
                resolve(coords);
              },
              error => {
                console.log('Location Error:', error);
                resolve(null);
              },
              options,
            );
          });

        const cachedPosition = await requestPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 60000,
        });
        if (cachedPosition) return cachedPosition;

        const accuratePosition = await requestPosition({
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 10000,
        });
        if (accuratePosition) return accuratePosition;

        return coordsRef.current;
      } catch (error) {
        console.log('Unable to get coords: ', error);
        return coordsRef.current;
      } */
    },
    [],
  );

  useEffect(() => {
    if (!isEditing) {
      fetchCurrentLocation({ showDeniedToast: true });
    }
  }, [fetchCurrentLocation, isEditing]);

  useEffect(() => {
    if (!business || prefilledRef.current || !masterData?.categories) return;
    prefilledRef.current = true;

    const addressDetails =
      typeof business.address === 'object' && business.address !== null
        ? business.address
        : { full_address: business.address };
    const categoryId =
      business.business_category_id ?? business.business_category?.id;
    const selectedType = businessTypeOptions.find(
      option =>
        String(option.id) === String(categoryId) ||
        option.label === business.business_category?.category_title,
    );
    const existingDistrict = business.districts?.[0];
    const districtValue =
      existingDistrict?.id ??
      existingDistrict?.district_code ??
      existingDistrict?.district ??
      business.district_ids?.split?.(',')?.[0] ??
      null;
    const countryPrefix = String(business.country_code || '+91');
    const normalizedCountryPrefix = countryPrefix.startsWith('+')
      ? countryPrefix
      : `+${countryPrefix}`;
    const phone = String(business.phone_number || '');
    const parsedPhone = parsePhoneNumberFromString(
      phone.startsWith('+') ? phone : `${normalizedCountryPrefix}${phone}`,
    );
    const nationalPhone =
      phone.startsWith('+') && parsedPhone?.countryCallingCode
        ? phone
            .slice(parsedPhone.countryCallingCode.length + 1)
            .replace(/\D/g, '')
        : phone;
    const latitude = Number(addressDetails?.latitude ?? business.latitude);
    const longitude = Number(addressDetails?.longitude ?? business.longitude);
    const coordinates = {
      latitude: Number.isFinite(latitude) ? latitude : DEFAULT_COORDS.latitude,
      longitude: Number.isFinite(longitude)
        ? longitude
        : DEFAULT_COORDS.longitude,
    };

    setName(business.business_name || '');
    setBusinessType(
      selectedType?.value ?? (categoryId == null ? null : String(categoryId)),
    );
    setCallingCode(countryPrefix.replace(/\D/g, '') || '');
    setCountryCode(parsedPhone?.country || '');
    setPhoneNumber(nationalPhone);
    setDescription(business.description || '');
    setAddress(addressDetails?.full_address || '');
    setDistrict(districtValue == null ? null : String(districtValue));
    setProfileUrl(
      getBusinessImageUri(business.business_image, masterData?.mediaBaseUrl),
    );
    setCurrentCoords(coordinates);
    coordsRef.current = coordinates;
  }, [
    business,
    businessTypeOptions,
    masterData?.categories,
    masterData?.mediaBaseUrl,
  ]);

  useEffect(() => {
    if (!createBusinessRes) return;

    const { status } = createBusinessRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      isSubmittingRef.current = false;
      setLoading(false);
      setVisible(true);
      dispatch(clearCreateBusinessRes());
    } else if (status === CONST.RESPONSES.FAILED) {
      isSubmittingRef.current = false;
      setLoading(false);
      ToastMessage.error(t(i18nKeys.TOAST.CREATE_BUSINESS_FAILED), 2500);
      dispatch(clearCreateBusinessRes());
    }
  }, [createBusinessRes, dispatch]);

  useEffect(() => {
    if (!updateBusinessRes) return;

    if (updateBusinessRes.status === CONST.RESPONSES.SUCCESS) {
      isSubmittingRef.current = false;
      setLoading(false);
      ToastMessage.success(
        updateBusinessRes.response?.message ||
          t(i18nKeys.TOAST.BUSINESS_UPDATED),
        2500,
      );
      dispatch(clearUpdateBusinessRes());
      goBack();
    } else if (updateBusinessRes.status === CONST.RESPONSES.FAILED) {
      isSubmittingRef.current = false;
      setLoading(false);
      ToastMessage.error(
        updateBusinessRes.response?.message || t(i18nKeys.TOAST.UPDATE_FAILED),
        3000,
      );
      dispatch(clearUpdateBusinessRes());
    }
  }, [dispatch, updateBusinessRes]);

  const handleCountrySelect = useCallback(country => {
    setCallingCode(country.dial_code.replace('+', ''));
    setCountryCode(country.code);
    setErrors(current => ({ ...current, phoneNumber: '' }));
  }, []);

  const clearFieldError = useCallback(field => {
    setErrors(current =>
      current[field] ? { ...current, [field]: '' } : current,
    );
  }, []);

  const handleNameChange = useCallback(
    v => {
      setName(v);
      clearFieldError('name');
    },
    [clearFieldError],
  );
  const handleDescriptionChange = useCallback(
    v => {
      setDescription(v);
      clearFieldError('description');
      requestAnimationFrame(() => keepVisible(descriptionWrapRef));
    },
    [clearFieldError, keepVisible],
  );
  const handleAddressChange = useCallback(
    v => {
      setAddress(v);
      clearFieldError('address');
      requestAnimationFrame(() => keepVisible(addressWrapRef));
    },
    [clearFieldError, keepVisible],
  );
  const handleDescriptionFocus = useCallback(() => {
    requestAnimationFrame(() => keepVisible(descriptionWrapRef));
  }, [keepVisible]);

  const handleAddressFocus = useCallback(() => {
    requestAnimationFrame(() => keepVisible(addressWrapRef));
  }, [keepVisible]);

  const selectedTypeLabel = useMemo(
    () =>
      businessTypeOptions.find(
        option => String(option.value) === String(businessType),
      )?.label,
    [businessTypeOptions, businessType],
  );

  const handleTypePress = useCallback(() => {
    Keyboard.dismiss();
    navigate(CONST.SCREENS.BUSINESS.CATEGORY, {
      returnKey: route.key,
      selectedId: businessType,
    });
  }, [businessType, route.key]);

  useEffect(() => {
    const picked = route?.params?.selectedCategory;
    if (!picked) return;
    setBusinessType(String(picked.id));
    clearFieldError('businessType');
  }, [clearFieldError, route?.params?.selectedCategory]);

  const handleDistrictChange = useCallback(
    item => {
      setDistrict(item.value);
      clearFieldError('district');
    },
    [clearFieldError],
  );

  const focusPhone = useCallback(() => phoneRef.current?.focus(), []);
  const focusDescription = useCallback(
    () => descriptionRef.current?.focus(),
    [],
  );
  const focusAddress = useCallback(() => addressRef.current?.focus(), []);
  const openImagePicker = useCallback(() => {
    Keyboard.dismiss();
    setImagePickerVisible(true);
  }, []);

  const handleSubmit = async () => {
    if (loading || isSubmittingRef.current) return;

    Keyboard.dismiss();

    const phoneValidation = validatePhone(countryCode, phoneNumber);
    const hasExistingImage =
      business?.business_image && business.business_image !== 'null';
    const nextErrors = {
      name: name.trim() ? '' : t(i18nKeys.ERROR.BUSINESS_NAME_REQUIRED),
      businessType: businessTypeOptions.some(
        type => String(type.value) === String(businessType),
      )
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_TYPE_REQUIRED),
      phoneNumber: !phoneNumber.trim()
        ? t(i18nKeys.ERROR.BUSINESS_PHONE_REQUIRED)
        : phoneValidation.isValid
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_PHONE_INVALID),
      description: description.trim()
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_DESCRIPTION_REQUIRED),
      address: address.trim()
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_ADDRESS_REQUIRED),
      district: districtOptions.some(
        item => String(item.value) === String(district),
      )
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_DISTRICT_REQUIRED),
      image:
        selectedImage?.path || hasExistingImage
          ? ''
          : t(i18nKeys.ERROR.BUSINESS_IMAGE_REQUIRED),
    };

    setErrors(nextErrors);

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) return;

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const latestCoords = isEditing
        ? coordsRef.current
        : await fetchCurrentLocation({ showDeniedToast: false });
      const addressDetails =
        typeof business?.address === 'object' && business.address !== null
          ? business.address
          : {};
      const matchedDistrict = districtOptions.find(
        item => String(item.value) === String(district),
      );
      const matchedType = businessTypeOptions.find(
        item => String(item.value) === String(businessType),
      );
      const businessImage = selectedImage?.path
        ? await uploadImage({
            image: selectedImage,
            folder: 'business_logo',
            config: masterData?.config,
            media: masterData?.mediaBaseUrl,
          })
        : business?.business_image;

      const payload = {
        ...(isEditing ? { business_page_id: business.id } : {}),
        business_name: name.trim(),
        business_image: businessImage,
        business_category_id:
          matchedType?.id ?? business?.business_category_id ?? 8,
        description: description.trim(),
        country_code: `+${callingCode}`,
        phone_number: phoneNumber.trim(),
        website: business?.website ?? (isEditing ? '' : ''),
        full_address: address.trim(),
        city: addressDetails.city ?? (isEditing ? '' : 'Surat'),
        state: addressDetails.state ?? (isEditing ? '' : 'Gujarat'),
        country: addressDetails.country ?? (isEditing ? '' : 'India'),
        zipcode: addressDetails.zipcode ?? (isEditing ? '' : '395007'),
        latitude: latestCoords?.latitude ?? currentCoords.latitude,
        longitude: latestCoords?.longitude ?? currentCoords.longitude,
        district_ids: String(
          matchedDistrict?.id ??
            business?.districts?.[0]?.id ??
            business?.district_ids ??
            '1',
        ),
      };

      if (isEditing) {
        dispatch(updateBusinessReq(payload));
      } else {
        dispatch(createBusinessRequest(payload));
      }
    } catch (error) {
      console.log('Submit error:', error);
      isSubmittingRef.current = false;
      setLoading(false);
      ToastMessage.error(
        error?.message || t(i18nKeys.ERROR.IMAGE_FAILED),
        3000,
      );
    }
  };

  const pickerOptions = {
    width: 400,
    height: 400,
    cropping: true,
    cropperCircleOverlay: true,
    compressImageQuality: 0.8,
    mediaType: 'photo',
  };

  const handleOpenCamera = () => {
    ImageCropPicker.openCamera(pickerOptions)
      .then(image => {
        setSelectedImage(image);
        setProfileUrl(image.path);
        clearFieldError('image');
      })
      .catch(error => {
        if (error.code !== 'E_PICKER_CANCELLED') {
          console.log('Camera Error: ', error);
        }
      });
  };

  const handleOpenGallery = () => {
    ImageCropPicker.openPicker(pickerOptions)
      .then(image => {
        setSelectedImage(image);
        setProfileUrl(image.path);
        clearFieldError('image');
      })
      .catch(error => {
        if (error.code !== 'E_PICKER_CANCELLED') {
          console.log('Gallery Error: ', error);
        }
      });
  };

  const handleClose = useCallback(() => {
    setVisible(false);
    goBack();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? undefined : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          automaticallyAdjustKeyboardInsets={true}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScroll={e => {
            scrollYRef.current = e.nativeEvent.contentOffset.y;
          }}
        >
          <View style={styles.titleContainer}>
            <TitleHeader
              title={t(
                isEditing
                  ? i18nKeys.HEADERS.EDIT_BUSINESS
                  : i18nKeys.HEADERS.CREATE_BUSINESS,
              )}
              disabled={loading}
            />
          </View>
          <Text style={styles.subtitle}>
            {t(i18nKeys.TEXTS.CREATE_BUSINESS_SUB)}
          </Text>

          <View style={styles.imagePicker}>
            <View
              style={[
                styles.storePlaceholder,
                errors.image && styles.imagePickerError,
              ]}
            >
              <Image
                source={imageSource}
                resizeMode="contain"
                style={styles.image}
              />
            </View>
            <TouchableOpacity
              style={styles.cameraPlaceholder}
              onPress={openImagePicker}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Image
                source={ICONS.CAMERA}
                resizeMode="contain"
                style={styles.image}
              />
            </TouchableOpacity>
          </View>
          {errors.image ? (
            <Text style={styles.fieldErrorText}>{errors.image}</Text>
          ) : null}

          <View style={styles.form}>
            <Input
              label={t(i18nKeys.LABELS.NAME)}
              ref={nameRef}
              value={name}
              onChangeText={handleNameChange}
              placeholder={t(i18nKeys.PLACEHOLDERS.STORE_NAME)}
              labelStyles={styles.fieldLabel}
              containerStyles={styles.fieldContainer}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              error={!!errors.name}
              erroMessage={errors.name}
              returnKeyType="next"
              onSubmitEditing={focusPhone}
              editable={!loading}
            />

            <View style={styles.typeField}>
              <Text style={styles.fieldLabel}>
                {t(i18nKeys.LABELS.BUSINESS_TYPE)}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleTypePress}
                disabled={loading}
                style={[
                  styles.typeRow,
                  errors.businessType && styles.typeRowError,
                ]}
              >
                <Text
                  style={[
                    styles.typeText,
                    !selectedTypeLabel && styles.typePlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {selectedTypeLabel ?? t(i18nKeys.PLACEHOLDERS.BUSINESS_TYPE)}
                </Text>
                <Image source={ICONS.RIGHT_ARROW} resizeMode="contain" />
              </TouchableOpacity>
              {errors.businessType ? (
                <Text style={styles.typeErrorText}>{errors.businessType}</Text>
              ) : null}
            </View>

            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              ref={phoneRef}
              value={phoneNumber}
              onChangeText={value => {
                setPhoneNumber(value);
                clearFieldError('phoneNumber');
              }}
              placeholder={t(i18nKeys.PLACEHOLDERS.STORE_NUMBER)}
              isPhone={true}
              callingCode={callingCode}
              onSelectCountry={handleCountrySelect}
              keyboardType="phone-pad"
              labelStyles={styles.fieldLabel}
              containerStyles={styles.fieldContainer}
              wrapperStyles={[styles.inputWrapper, { height: METRICS.s(34) }]}
              pickerStyles={styles.phonePicker}
              error={!!errors.phoneNumber}
              erroMessage={errors.phoneNumber}
              errorTextStyles={{ marginLeft: METRICS.s(70) }}
              returnKeyType="next"
              onSubmitEditing={focusDescription}
              editable={!loading}
            />

            <View ref={descriptionWrapRef} collapsable={false}>
              <Input
                label={t(i18nKeys.TEXTS.DESCRIPTION)}
                ref={descriptionRef}
                value={description}
                onChangeText={handleDescriptionChange}
                onFocus={handleDescriptionFocus}
                placeholder={t(i18nKeys.PLACEHOLDERS.DESCRIPTION_STORE)}
                containerStyles={styles.fieldContainer}
                labelStyles={styles.fieldLabel}
                multiline={true}
                numberOfLines={4}
                wrapperStyles={[styles.inputWrapper, { height: METRICS.s(40) }]}
                rowStyles={styles.inputRow}
                error={!!errors.description}
                erroMessage={errors.description}
                returnKeyType="next"
                onSubmitEditing={focusAddress}
                editable={!loading}
                submitBehaviour="submit"
              />
            </View>

            <View ref={addressWrapRef} collapsable={false}>
              <Input
                label={t(i18nKeys.LABELS.ADDRESS)}
                ref={addressRef}
                value={address}
                onChangeText={handleAddressChange}
                onFocus={handleAddressFocus}
                placeholder={t(i18nKeys.PLACEHOLDERS.ADDRESS)}
                labelStyles={styles.fieldLabel}
                containerStyles={styles.fieldContainer}
                multiline={true}
                numberOfLines={5}
                wrapperStyles={[styles.inputWrapper, { height: METRICS.s(40) }]}
                rowStyles={styles.inputRow}
                error={!!errors.address}
                erroMessage={errors.address}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                editable={!loading}
              />
            </View>

            <DropdownInput
              label={t(i18nKeys.LABELS.DISTRICT)}
              placeholder={t(i18nKeys.PLACEHOLDERS.DISTRICT)}
              data={districtOptions}
              value={district}
              onChange={handleDistrictChange}
              containerStyles={styles.dropdownContainer}
              labelStyles={styles.fieldLabel}
              error={!!errors.district}
              errorMessage={errors.district}
              disabeld={loading}
              wrapperStyles={styles.dropdownWrapper}
            />
          </View>

          <Button
            title={
              loading
                ? t(i18nKeys.BUTTONS.SUBMITTING)
                : t(isEditing ? i18nKeys.BUTTONS.SAVE : i18nKeys.BUTTONS.SUBMIT)
            }
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
            onPress={handleSubmit}
          />

          <SuccessModal visible={visible} onClose={handleClose} />
        </ScrollView>
      </KeyboardAvoidingView>

      <ImagePickerModal
        visible={imagePickerVisible}
        onClose={() => setImagePickerVisible(false)}
        onCameraPress={handleOpenCamera}
        onGalleryPress={handleOpenGallery}
      />
    </SafeAreaView>
  );
};

export default CreateBusiness;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: METRICS.ms(20),
  },
  titleContainer: {
    paddingHorizontal: METRICS.s(20),
    marginTop: METRICS.ms(10),
  },
  subtitle: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    textAlign: 'center',
    marginTop: METRICS.ms(2),
  },
  imagePicker: {
    alignSelf: 'center',
    width: METRICS.s(88),
    height: METRICS.s(88),
    marginTop: METRICS.ms(12),
    marginBottom: METRICS.ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageLabel: {
    alignSelf: 'center',
    marginTop: METRICS.ms(12),
    marginBottom: 0,
  },
  storePlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.s(44),
    backgroundColor: COLORS.LIGHT_BLUE_10,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  imagePickerError: {
    borderWidth: 1,
    borderColor: COLORS.RED,
  },
  fieldErrorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    marginTop: METRICS.ms(-6),
    marginBottom: METRICS.ms(8),
    textAlign: 'center',
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  cameraPlaceholder: {
    position: 'absolute',
    right: -METRICS.s(5),
    bottom: METRICS.s(0),
    width: METRICS.s(32),
    height: METRICS.s(32),
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  form: {
    //marginTop: METRICS.ms(4),
    gap: METRICS.ms(0),
    paddingHorizontal: METRICS.ms(36),
  },
  field: {
    marginBottom: METRICS.ms(2),
  },
  fieldLabel: {
    color: COLORS.TEXT_MUTED,
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontSize: Typography.fontSizes.fs13,
    marginBottom: METRICS.ms(6),
  },
  inputRow: {
    minHeight: METRICS.ms(42),
    marginLeft: -METRICS.ms(10),
  },
  inputWrapper: {
    flex: 1,
    height: METRICS.ms(34),
  },
  growWrapper: {
    flex: 1,
    height: 'auto',
    minHeight: METRICS.s(34),
  },
  phonePicker: {
    height: METRICS.s(34),
    paddingBottom: METRICS.ms(2),
  },
  fieldContainer: {
    marginBottom: METRICS.ms(22),
  },
  dropdownWrapper: {
    marginBottom: METRICS.ms(28),
  },
  dropdownContainer: {
    height: METRICS.ms(34),
    paddingBottom: METRICS.ms(8),
  },
  submitButton: {
    alignSelf: 'center',
    marginTop: METRICS.ms(6),
    width: '67%',
    height: METRICS.s(49),
    borderRadius: METRICS.s(16),
  },
  typeField: {
    marginBottom: METRICS.ms(28),
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: METRICS.ms(34),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
  },
  typeRowError: {
    borderBottomColor: COLORS.RED,
  },
  typeText: {
    flex: 1,
    paddingRight: METRICS.ms(8),
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  typePlaceholder: {
    color: COLORS.TEXT_MUTED,
  },
  typeErrorText: {
    marginTop: METRICS.ms(4),
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.RED,
  },
});
