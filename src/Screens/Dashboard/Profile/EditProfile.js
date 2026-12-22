import {
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from 'react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { navigate, ToastMessage, uploadImage } from '../../../Helpers';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { CONST, ICONS } from '../../../Config';
import { Input, Button, TitleHeader } from '../../../Components/Common';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useSelector } from 'react-redux';
import { ImagePickerModal } from '../../../Components/Modals';
import {
  authAPI,
  useEditProfileMutation,
  useGetProfileQuery,
} from '../../../Redux/APIs';

const EditProfile = () => {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [viewportHeight, setViewportHeight] = useState(0);

  const userToken = useSelector(state => state.auth?.userToken);
  const authMasterDetails = useSelector(state => state.auth?.masterDetails);
  const cachedMasterDetails = useSelector(
    state => authAPI.endpoints.getMasterDetails.select()(state)?.data,
  );

  const masterData = useMemo(() => {
    const raw =
      authMasterDetails?.response ??
      authMasterDetails?.data ??
      cachedMasterDetails?.response ??
      cachedMasterDetails?.data ??
      cachedMasterDetails;
    return raw?.mediaBaseUrl ? raw : raw?.data ?? raw;
  }, [authMasterDetails, cachedMasterDetails]);

  const { data: profileResponse } = useGetProfileQuery(undefined, {
    skip: !userToken,
  });

  const profileData = useMemo(
    () =>
      profileResponse?.response?.data ??
      profileResponse?.response ??
      profileResponse?.data ??
      profileResponse,
    [profileResponse],
  );

  const [editProfileMutation, { isLoading: isSaving }] =
    useEditProfileMutation();

  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState(false);
  const [nameErrorMsg, setNameErrorMsg] = useState('');
  const [district, setDistrict] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [profileUri, setProfileUrl] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [visible, setVisible] = useState(false);

  const isCompact =
    (viewportHeight || height - insets.top - insets.bottom) < 700;
  const selectedImageRef = useRef(selectedImage);
  selectedImageRef.current = selectedImage;
  const profileSnapshot = useRef(null);

  const baseUrl = String(masterData?.mediaBaseUrl?.baseUrl ?? '').replace(
    /\/+$/,
    '',
  );
  const folder = String(
    masterData?.mediaBaseUrl?.profile_image ??
      masterData?.mediaBaseUrl?.profileImage ??
      'profile-image',
  ).replace(/^\/+|\/+$/g, '');

  const imageSource =
    profileUri && profileUri !== 'null'
      ? { uri: profileUri }
      : ICONS.PROFILE_PLACEHOLDER;

  const initialFullName = (profileData?.full_name ?? '').trim();
  const nameChanged = fullName?.trim() !== initialFullName;
  const profileChanged = Boolean(selectedImage?.path);
  const changed = nameChanged || profileChanged;

  useEffect(() => {
    if (!profileData) return;

    setFullName(profileData?.full_name ?? '');
    setDistrict(profileData?.districts?.[0]?.district || null);
    setPhoneNumber(profileData?.phone_number ?? '');

    if (!selectedImageRef.current?.path) {
      const rawImage = String(profileData?.profile_image ?? '').trim();
      if (rawImage && rawImage !== 'null' && rawImage !== 'undefined') {
        if (/^(https?:\/\/|file:\/\/|content:\/\/)/i.test(rawImage)) {
          setProfileUrl(rawImage);
        } else if (baseUrl && /^https?:\/\//i.test(baseUrl)) {
          const cleanName = rawImage.replace(/^\/+/, '');
          const key =
            cleanName.includes('/') || cleanName.startsWith(`${folder}/`)
              ? cleanName
              : `${folder}/${cleanName}`;
          setProfileUrl(`${baseUrl}/${key}`);
        } else {
          setProfileUrl(null);
        }
      } else {
        setProfileUrl(null);
      }
    }
  }, [baseUrl, folder, profileData]);

  const pickerOptions = {
    width: 400,
    height: 400,
    cropping: true,
    cropperCircleOverlay: true,
    compressImageQuality: 0.8,
    mediaType: 'photo',
  };

  const handleOpenCamera = useCallback(() => {
    if (isSaving) return;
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
  }, [isSaving]);

  const handleOpenGallery = useCallback(() => {
    if (isSaving) return;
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
  }, [isSaving]);

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    const updatedFullName = fullName?.trim();
    if (!updatedFullName) {
      setNameError(true);
      setNameErrorMsg(t(i18nKeys.ERROR.FULLNAME_ERROR));
      return;
    }
    if (!changed) return;

    Keyboard.dismiss();
    profileSnapshot.current = {
      full_name: profileData?.full_name,
      profile_image: profileData?.profile_image,
      profileUri,
    };

    try {
      const formData = new FormData();
      formData.append('full_name', updatedFullName);
      if (profileData?.email_id) {
        formData.append('email', profileData.email_id);
      }

      if (selectedImage?.path) {
        const fileName = await uploadImage({
          image: selectedImage,
          folder: 'profile_image',
          config: masterData?.config,
          media: masterData?.mediaBaseUrl,
        });
        formData.append('profile_image', fileName);
      }

      await editProfileMutation(formData).unwrap();
      profileSnapshot.current = null;
      setSelectedImage(null);
      navigate(CONST.SCREENS.MAIN, {
        screen: CONST.SCREENS.DASHBOARD.PROFILE,
      });
    } catch (error) {
      if (profileSnapshot.current) {
        setFullName(profileSnapshot.current.full_name ?? '');
        setProfileUrl(profileSnapshot.current.profileUri ?? null);
        profileSnapshot.current = null;
      }

      const rawData = error?.data;
      if (typeof rawData === 'string' && rawData.trim().startsWith('<')) {
        ToastMessage.error(t(i18nKeys.ERROR.NO_SERVICE), 3500);
        return;
      }

      ToastMessage.error(
        rawData?.message || error?.message || t(i18nKeys.ERROR.IMAGE_FAILED),
        3500,
      );
    }
  }, [
    changed,
    editProfileMutation,
    fullName,
    isSaving,
    masterData?.config,
    masterData?.mediaBaseUrl,
    profileData?.email_id,
    profileData?.full_name,
    profileData?.profile_image,
    profileUri,
    selectedImage,
  ]);

  const handleChange = useCallback(() => {
    if (isSaving) return;
    navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
      phoneNumber: profileData?.phone_number,
      countryCode: profileData?.country_code,
      isChange: true,
    });
  }, [isSaving, profileData?.country_code, profileData?.phone_number]);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView
        style={styles.safeContainer}
        onLayout={event => {
          const nextHeight = event.nativeEvent.layout.height;
          setViewportHeight(current =>
            current === nextHeight ? current : nextHeight,
          );
        }}
      >
        <View
          style={[
            styles.contentContainer,
            isCompact && styles.compactContentContainer,
          ]}
        >
          <TitleHeader
            title={t(i18nKeys.HEADERS.EDIT_PROFILE)}
            containerStyles={isCompact && styles.compactTitleHeader}
            disabled={isSaving}
          />
          <View
            style={[
              styles.avatarSection,
              isCompact && styles.compactAvatarSection,
            ]}
          >
            <View
              style={[
                styles.avatarWrapper,
                isCompact && styles.compactAvatarWrapper,
              ]}
            >
              <View style={styles.avatarClip}>
                <Image
                  source={imageSource}
                  resizeMode={
                    profileUri && profileUri !== 'null' ? 'cover' : 'contain'
                  }
                  style={styles.avatarImage}
                />
              </View>
              <TouchableOpacity
                style={[
                  styles.cameraBadge,
                  isCompact && styles.compactCameraBadge,
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  Keyboard.dismiss();
                  setVisible(true);
                }}
                disabled={isSaving}
              >
                <Image
                  source={ICONS.CAMERA}
                  resizeMode="contain"
                  style={styles.cameraIcon}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.formContainer,
              isCompact && styles.compactFormContainer,
            ]}
          >
            <Input
              label={t(i18nKeys.LABELS.FULL_NAME)}
              value={fullName}
              capitalize={true}
              onChangeText={text => {
                setFullName(text);
                if (nameError) {
                  setNameError(false);
                  setNameErrorMsg('');
                }
              }}
              error={nameError}
              erroMessage={nameErrorMsg}
              errorTextStyles={styles.errorText}
              rowStyles={[styles.inputRow, isCompact && styles.compactInputRow]}
              labelStyles={styles.labelStyles}
              wrapperStyles={styles.wrapperStyles}
              editable={!isSaving}
            />
            <Input
              label={t(i18nKeys.LABELS.DISTRICT)}
              value={district}
              onChangeText={setDistrict}
              rowStyles={[
                styles.inputRow,
                isCompact && styles.compactInputRow,
                { opacity: 0.5 },
              ]}
              editable={false}
              labelStyles={styles.labelStyles}
              wrapperStyles={styles.wrapperStyles}
            />
            <View style={styles.phoneInputWrapper}>
              <Input
                label={t(i18nKeys.LABELS.PHONE_NUMBER)}
                value={phoneNumber}
                editable={false}
                rowStyles={[
                  styles.inputRow,
                  isCompact && styles.compactInputRow,
                ]}
                labelStyles={styles.labelStyles}
                wrapperStyles={styles.wrapperStyles}
              />
              <TouchableOpacity
                style={styles.changeButton}
                activeOpacity={0.8}
                onPress={handleChange}
                disabled={isSaving}
              >
                <Text style={styles.changeButtonText}>
                  {t(i18nKeys.BUTTONS.CHANGE)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.footerContainer,
              isCompact && styles.compactFooterContainer,
            ]}
          >
            <Button
              title={
                isSaving ? t(i18nKeys.BUTTONS.SAVING) : t(i18nKeys.BUTTONS.SAVE)
              }
              loading={isSaving}
              disabled={isSaving || (!changed && Boolean(fullName.trim()))}
              onPress={handleSave}
            />
          </View>
        </View>

        <ImagePickerModal
          visible={visible && !isSaving}
          onClose={() => setVisible(false)}
          onCameraPress={handleOpenCamera}
          onGalleryPress={handleOpenGallery}
        />
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default EditProfile;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
  },
  contentContainer: {
    flex: 1,
  },
  compactContentContainer: {
    paddingVertical: METRICS.ms(6),
  },
  compactTitleHeader: {
    marginBottom: METRICS.ms(4),
  },
  avatarSection: {
    alignItems: 'center',
    marginVertical: METRICS.ms(19),
  },
  compactAvatarSection: {
    marginVertical: METRICS.ms(8),
  },
  avatarWrapper: {
    width: METRICS.s(100),
    height: METRICS.s(100),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  compactAvatarWrapper: {
    width: METRICS.s(78),
    height: METRICS.s(78),
  },
  avatarClip: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -5,
    right: -8,
    width: METRICS.s(40),
    height: METRICS.s(40),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCameraBadge: {
    width: METRICS.s(32),
    height: METRICS.s(32),
  },
  cameraIcon: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    width: '100%',
    marginTop: METRICS.ms(10),
  },
  compactFormContainer: {
    marginTop: METRICS.ms(4),
  },
  inputRow: {
    marginBottom: METRICS.s(6),
  },
  compactInputRow: {
    marginBottom: METRICS.s(3),
  },
  phoneInputWrapper: {
    position: 'relative',
  },
  changeButton: {
    position: 'absolute',
    right: 0,
    top: -2,
    padding: METRICS.ms(4),
  },
  changeButtonText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  footerContainer: {
    width: '100%',
    marginTop: 'auto',
    alignItems: 'center',
  },
  compactFooterContainer: {
    marginTop: METRICS.ms(12),
  },
  labelStyles: {
    marginLeft: METRICS.ms(12),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  wrapperStyles: {
    flex: 0,
    alignSelf: 'flex-start',
    width: '100%',
    height: METRICS.s(24),
    marginLeft: 0,
    paddingLeft: 0,
  },
  errorText: {
    marginLeft: METRICS.ms(10),
  },
});
