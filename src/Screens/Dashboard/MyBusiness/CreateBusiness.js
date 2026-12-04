import React, { useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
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
import { ICONS } from '../../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useSelector, useDispatch } from 'react-redux';
import { ImagePickerModal } from '../../../Components/Modals';

const BUSINESS_TYPES = [
  { label: 'Fashion', value: 'Fashion' },
  { label: 'Food & Beverage', value: 'Food & Beverage' },
  { label: 'Retail', value: 'Retail' },
  { label: 'Services', value: 'Services' },
];

const DISTRICTS = [
  { label: 'M9', value: 'M9' },
  { label: 'Central', value: 'Central' },
  { label: 'North', value: 'North' },
  { label: 'South', value: 'South' },
];

const CreateBusiness = () => {
  const dispatch = useDispatch();

  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const descriptionRef = useRef(null);
  const addressRef = useRef(null);
  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState(null);
  const [callingCode, setCallingCode] = useState('91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState(null);
  const [loading, setLoading] = useState(false);

  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [profileUrl, setProfileUrl] = useState(null);

  const IMAGE_URL = masterData?.mediaBaseUrl?.baseUrl;
  const imageSource =
    profileUrl && profileUrl !== 'null'
      ? { uri: profileUrl }
      : ICONS.PROFILE_PLACEHOLDER;

  const handleCountrySelect = country => {
    setCallingCode(country.dial_code.replace('+', ''));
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
    if (loading) return;
    ImageCropPicker.openCamera(pickerOptions)
      .then(image => {
        setSelectedImage(image);
        setProfileUrl(image.path);
      })
      .catch(error => {
        if (error.code !== 'E_PICKER_CANCELLED') {
          console.log('Camera Error: ', error);
        }
      });
  };

  const handleOpenGallery = () => {
    if (loading) return;
    ImageCropPicker.openPicker(pickerOptions)
      .then(image => {
        setSelectedImage(image);
        setProfileUrl(image.path);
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
            <View style={styles.storePlaceholder}>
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

          <View style={styles.form}>
            <Input
              label={t(i18nKeys.LABELS.NAME)}
              ref={nameRef}
              value={name}
              onChangeText={setName}
              placeholder={t(i18nKeys.PLACEHOLDERS.STORE_NAME)}
              labelStyles={styles.fieldLabel}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
            />

            <DropdownInput
              label={t(i18nKeys.LABELS.BUSINESS_TYPE)}
              placeholder={t(i18nKeys.PLACEHOLDERS.BUSINESS_TYPE)}
              data={BUSINESS_TYPES}
              value={businessType}
              onChange={item => setBusinessType(item.value)}
              containerStyles={styles.dropdownContainer}
              labelStyles={styles.fieldLabel}
            />

            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              ref={phoneRef}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder={t(i18nKeys.PLACEHOLDERS.STORE_NUMBER)}
              isPhone={true}
              callingCode={callingCode}
              onSelectCountry={handleCountrySelect}
              keyboardType="phone-pad"
              labelStyles={styles.fieldLabel}
              wrapperStyles={[styles.inputWrapper, { height: METRICS.s(41) }]}
              //rowStyles={styles.inputRow}
              returnKeyType="next"
              onSubmitEditing={() => descriptionRef.current?.focus()}
            />

            <Input
              label={t(i18nKeys.TEXTS.DESCRIPTION)}
              ref={descriptionRef}
              value={description}
              onChangeText={setDescription}
              placeholder={t(i18nKeys.PLACEHOLDERS.DESCRIPTION_STORE)}
              labelStyles={styles.fieldLabel}
              multiline={true}
              numberOfLines={5}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              returnKeyType="next"
              onSubmitEditing={() => addressRef.current?.focus()}
            />

            <Input
              label={t(i18nKeys.LABELS.ADDRESS)}
              ref={addressRef}
              value={address}
              onChangeText={setAddress}
              placeholder={t(i18nKeys.PLACEHOLDERS.ADDRESS)}
              labelStyles={styles.fieldLabel}
              multiline={true}
              numberOfLines={5}
              wrapperStyles={styles.inputWrapper}
              rowStyles={styles.inputRow}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />

            <DropdownInput
              label={t(i18nKeys.LABELS.DISTRICT)}
              placeholder={t(i18nKeys.PLACEHOLDERS.DISTRICT)}
              data={DISTRICTS}
              value={district}
              onChange={item => setDistrict(item.value)}
              containerStyles={styles.dropdownContainer}
              labelStyles={styles.fieldLabel}
            />
          </View>

          <Button
            title={
              loading
                ? t(i18nKeys.BUTTONS.SUBMITTING)
                : t(i18nKeys.BUTTONS.SUBMIT)
            }
            style={styles.submitButton}
            loading={loading}
          />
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
    //lineHeight: METRICS.ms(32),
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
  storePlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.s(44),
    backgroundColor: COLORS.LIGHT_BLUE_10,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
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
    paddingHorizontal: METRICS.ms(36),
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
