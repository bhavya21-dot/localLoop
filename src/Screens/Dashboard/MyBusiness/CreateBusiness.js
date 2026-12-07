import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { goBack, ToastMessage, validatePhone } from '../../../Helpers';
import ImageCropPicker from 'react-native-image-crop-picker';
import { ImagePickerModal, SuccessModal } from '../../../Components/Modals';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearCreateBusinessRes,
  createBusinessRequest,
} from '../../../Redux/Slices/BusinessSlice';
import Geolocation from '@react-native-community/geolocation';

const BUSINESS_TYPES = [
  { label: 'Fashion', value: 'Fashion', id: 1 },
  { label: 'Food & Beverage', value: 'Food & Beverage', id: 2 },
  { label: 'Retail', value: 'Retail', id: 3 },
  { label: 'Services', value: 'Services', id: 4 },
];

const DISTRICTS = [
  { label: 'M9', value: 'M9', id: 1 },
  { label: 'Central', value: 'Central', id: 2 },
  { label: 'North', value: 'North', id: 3 },
  { label: 'South', value: 'South', id: 4 },
];

const DEFAULT_COORDS = {
  latitude: 21.1702,
  longitude: 72.8311,
};

const getImageFileName = image => {
  if (!image) return '';
  if (image.filename) return image.filename;
  if (image.path) {
    const parts = image.path.split('/');
    return parts[parts.length - 1] || 'business_image.jpg';
  }
  return '';
};

const CreateBusiness = () => {
  const dispatch = useDispatch();
  const { createBusinessRes } = useSelector(state => state.business);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const descriptionRef = useRef(null);
  const addressRef = useRef(null);
  const coordsRef = useRef(DEFAULT_COORDS);
  const isSubmittingRef = useRef(false);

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

  const imageSource =
    profileUrl && profileUrl !== 'null'
      ? { uri: profileUrl }
      : ICONS.PROFILE_PLACEHOLDER;

  const fetchCurrentLocation = useCallback(
    async ({ showDeniedToast = false } = {}) => {
      try {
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

        return await new Promise(resolve => {
          Geolocation.getCurrentPosition(
            position => {
              const coords = {
                latitude:
                  position?.coords?.latitude ?? coordsRef.current.latitude,
                longitude:
                  position?.coords?.longitude ?? coordsRef.current.longitude,
              };
              coordsRef.current = coords;
              setCurrentCoords(coords);
              resolve(coords);
            },
            error => {
              console.log('Location Error: ', error);
              resolve(coordsRef.current);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 10000,
            },
          );
        });
      } catch (error) {
        console.log('Unable to get coords: ', error);
        return coordsRef.current;
      }
    },
    [],
  );

  useEffect(() => {
    fetchCurrentLocation({ showDeniedToast: true });
  }, [fetchCurrentLocation]);

  useEffect(() => {
    if (!createBusinessRes) return;

    const { status } = createBusinessRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      isSubmittingRef.current = false;
      setLoading(false);
      setVisible(true);
      dispatch(clearCreateBusinessRes());
      goBack();
    } else if (status === CONST.RESPONSES.FAILED) {
      isSubmittingRef.current = false;
      setLoading(false);
      ToastMessage.error('Failed to create business');
      dispatch(clearCreateBusinessRes());
    }
  }, [createBusinessRes, dispatch]);

  const handleCountrySelect = country => {
    setCallingCode(country.dial_code.replace('+', ''));
    setCountryCode(country.code);
    setErrors(current => ({ ...current, phoneNumber: '' }));
  };

  const clearFieldError = field => {
    setErrors(current =>
      current[field] ? { ...current, [field]: '' } : current,
    );
  };

  const handleSubmit = async () => {
    if (loading || isSubmittingRef.current) return;

    Keyboard.dismiss();

    const phoneValidation = validatePhone(countryCode, phoneNumber);
    const nextErrors = {
      name: name.trim() ? '' : t(i18nKeys.ERROR.BUSINESS_NAME_REQUIRED),
      businessType: BUSINESS_TYPES.some(type => type.value === businessType)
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
      district: DISTRICTS.some(item => item.value === district)
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_DISTRICT_REQUIRED),
      image: selectedImage?.path
        ? ''
        : t(i18nKeys.ERROR.BUSINESS_IMAGE_REQUIRED),
    };

    setErrors(nextErrors);

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) return;

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const latestCoords = await fetchCurrentLocation({
        showDeniedToast: false,
      });
      const matchedDistrict = DISTRICTS.find(d => d.value === district);
      const matchedType = BUSINESS_TYPES.find(
        tItem => tItem.value === businessType,
      );

      const payload = {
        business_name: name.trim(),
        business_image: getImageFileName(selectedImage),
        business_category_id: matchedType?.id ?? 8,
        description: description.trim(),
        country_code: `+${callingCode}`,
        phone_number: phoneNumber.trim(),
        website: 'https://techhub.example.com',
        full_address: address.trim(),
        city: 'Surat',
        state: 'Gujarat',
        country: 'India',
        zipcode: '395007',
        latitude: latestCoords?.latitude ?? currentCoords.latitude,
        longitude: latestCoords?.longitude ?? currentCoords.longitude,
        district_ids: String(matchedDistrict?.id ?? '1'),
      };

      dispatch(createBusinessRequest(payload));
    } catch (error) {
      console.log('Submit error:', error);
      isSubmittingRef.current = false;
      setLoading(false);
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.titleContainer}>
            <TitleHeader title={t(i18nKeys.HEADERS.CREATE_BUSINESS)} />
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
                source={imageSource ? imageSource : ICONS.STORE_PLACEHOLDER}
                resizeMode="contain"
                style={styles.image}
              />
            </View>
            <TouchableOpacity
              style={styles.cameraPlaceholder}
              onPress={() => {
                Keyboard.dismiss();
                setImagePickerVisible(true);
              }}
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
              onChangeText={value => {
                setName(value);
                clearFieldError('name');
              }}
              placeholder={t(i18nKeys.PLACEHOLDERS.STORE_NAME)}
              labelStyles={styles.fieldLabel}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              error={!!errors.name}
              erroMessage={errors.name}
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
            />

            <DropdownInput
              label={t(i18nKeys.LABELS.BUSINESS_TYPE)}
              placeholder={t(i18nKeys.PLACEHOLDERS.BUSINESS_TYPE)}
              data={BUSINESS_TYPES}
              value={businessType}
              onChange={item => {
                setBusinessType(item.value);
                clearFieldError('businessType');
              }}
              containerStyles={styles.dropdownContainer}
              labelStyles={styles.fieldLabel}
              error={!!errors.businessType}
              errorMessage={errors.businessType}
            />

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
              wrapperStyles={[styles.inputWrapper, { height: METRICS.s(41) }]}
              error={!!errors.phoneNumber}
              erroMessage={errors.phoneNumber}
              returnKeyType="next"
              onSubmitEditing={() => descriptionRef.current?.focus()}
            />

            <Input
              label={t(i18nKeys.TEXTS.DESCRIPTION)}
              ref={descriptionRef}
              value={description}
              onChangeText={value => {
                setDescription(value);
                clearFieldError('description');
              }}
              placeholder={t(i18nKeys.PLACEHOLDERS.DESCRIPTION_STORE)}
              labelStyles={styles.fieldLabel}
              multiline={true}
              numberOfLines={5}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              error={!!errors.description}
              erroMessage={errors.description}
              returnKeyType="next"
              onSubmitEditing={() => addressRef.current?.focus()}
            />

            <Input
              label={t(i18nKeys.LABELS.ADDRESS)}
              ref={addressRef}
              value={address}
              onChangeText={value => {
                setAddress(value);
                clearFieldError('address');
              }}
              placeholder={t(i18nKeys.PLACEHOLDERS.ADDRESS)}
              labelStyles={styles.fieldLabel}
              multiline={true}
              numberOfLines={5}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              error={!!errors.address}
              erroMessage={errors.address}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />

            <DropdownInput
              label={t(i18nKeys.LABELS.DISTRICT)}
              placeholder={t(i18nKeys.PLACEHOLDERS.DISTRICT)}
              data={DISTRICTS}
              value={district}
              onChange={item => {
                setDistrict(item.value);
                clearFieldError('district');
              }}
              containerStyles={styles.dropdownContainer}
              labelStyles={styles.fieldLabel}
              error={!!errors.district}
              errorMessage={errors.district}
            />
          </View>

          <Button
            title={
              loading
                ? t(i18nKeys.BUTTONS.SUBMITTING)
                : t(i18nKeys.BUTTONS.SUBMIT)
            }
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
            onPress={handleSubmit}
          />

          <SuccessModal visible={visible} onClose={() => setVisible(false)} />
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
  header: {
    minHeight: METRICS.s(36),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: METRICS.ms(8),
  },
  backButton: {
    width: METRICS.s(28),
    height: METRICS.s(32),
    justifyContent: 'center',
  },
  backPlaceholder: {
    color: COLORS.TEXT_DARK,
    fontSize: METRICS.ms(32),
    lineHeight: METRICS.ms(34),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  titleContainer: {
    paddingHorizontal: METRICS.s(20),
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
    marginTop: METRICS.ms(18),
    marginBottom: METRICS.ms(10),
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
    marginTop: METRICS.ms(4),
    paddingHorizontal: METRICS.ms(30),
  },
  fieldLabel: {
    color: COLORS.TEXT_MUTED,
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontSize: Typography.fontSizes.fs13,
    marginBottom: METRICS.ms(10),
    height: METRICS.s(20),
  },
  inputRow: {
    minHeight: METRICS.s(32),
    marginLeft: -METRICS.ms(10),
  },
  inputWrapper: {
    flex: 1,
    height: METRICS.s(34),
  },
  dropdownContainer: {
    marginBottom: METRICS.ms(22),
  },
  submitButton: {
    alignSelf: 'center',
    marginTop: METRICS.ms(10),
    width: '67%',
    height: METRICS.s(49),
    borderRadius: METRICS.s(16),
  },
});
