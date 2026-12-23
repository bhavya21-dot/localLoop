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
import React, { useEffect, useRef, useState } from 'react';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { goBack, navigate, ToastMessage, uploadImage } from '../../../Helpers';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { CONST, ICONS } from '../../../Config';
import { Input, Button, TitleHeader } from '../../../Components/Common';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearEditState,
  editProfileRequest,
  updateProfile,
} from '../../../Redux/Slices/ProfileSlice';
import { ImagePickerModal } from '../../../Components/Modals';

const EditProfile = () => {
  const dispatch = useDispatch();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [viewportHeight, setViewportHeight] = useState(0);
  const { editProfileRes, getProfileRes } = useSelector(state => state.profile);
  const profileData = getProfileRes?.response?.data ?? getProfileRes?.response;
  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;

  // Screen States
  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState(false);
  const [nameErrorMsg, setNameErrorMsg] = useState('');
  const [district, setDistrict] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileUri, setProfileUrl] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [visible, setVisible] = useState(false);
  const isCompact =
    (viewportHeight || height - insets.top - insets.bottom) < 700;
  const isSubmiting = useRef(null);
  const profileSnapshot = useRef(null);
  const IMAGE_URL = masterData?.mediaBaseUrl?.baseUrl;
  const imageSource =
    profileUri && profileUri !== 'null'
      ? { uri: profileUri }
      : ICONS.PROFILE_PLACEHOLDER;

  // Track changes in form
  const initialFullName = (profileData?.full_name ?? '').trim();
  const nameChanged = fullName?.trim() !== initialFullName;
  const profileChanged = Boolean(selectedImage?.path);
  const changed = nameChanged || profileChanged;

  /* ----------------------------------------------------------------
PROFILE DATA
------------------------------------------------------------------- */

  useEffect(() => {
    if (profileData) {
      setFullName(profileData?.full_name);
      setDistrict(profileData?.districts?.[0]?.district || null);
      setPhoneNumber(profileData?.phone_number);
      if (!selectedImage?.path) {
        if (
          profileData?.profile_image &&
          profileData.profile_image !== 'null'
        ) {
          const imageName = profileData.profile_image;
          const imageUrl = /^https?:\/\//i.test(imageName)
            ? imageName
            : `${IMAGE_URL}profile-image/${imageName.replace(/^\/+/, '')}`;
          setProfileUrl(imageUrl);
        } else {
          setProfileUrl(null);
        }
      }
    }
  }, [profileData, IMAGE_URL, selectedImage]);

  /* ----------------------------------------------------------------
IMAGE PICKER HANDLERS
------------------------------------------------------------------- */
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

  /* ----------------------------------------------------------------
SAVE PROFILE & RESPONSE HANDLING
------------------------------------------------------------------- */

  const handleSave = async () => {
    if (loading) return;
    const updatedFullName = fullName?.trim();
    if (!updatedFullName) {
      setNameError(true);
      setNameErrorMsg(t(i18nKeys.ERROR.FULLNAME_ERROR));
      return;
    }
    if (!changed) return;

    Keyboard.dismiss();
    setLoading(true);
    profileSnapshot.current = {
      full_name: profileData?.full_name,
      profile_image: profileData?.profile_image,
    };
    dispatch(updateProfile({ full_name: updatedFullName }));

    try {
      const formData = new FormData();
      formData.append('full_name', updatedFullName);
      formData.append('email', profileData?.email_id);

      if (selectedImage?.path) {
        const fileName = await uploadImage({
          image: selectedImage,
          folder: 'profile_image',
          config: masterData?.config,
          media: masterData?.mediaBaseUrl,
        });
        formData.append('profile_image', fileName);
        dispatch(updateProfile({ profile_image: fileName }));
      }
      dispatch(editProfileRequest(formData));
      isSubmiting.current = true;
    } catch (e) {
      if (profileSnapshot.current) {
        dispatch(updateProfile(profileSnapshot.current));
        profileSnapshot.current = null;
      }
      setLoading(false);
      ToastMessage.error(t(i18nKeys.ERROR.IMAGE_FAILED), 2000);
    }
  };

  useEffect(() => {
    const handleEditProfile = () => {
      if (!editProfileRes) return;

      const { status, response } = editProfileRes;
      //console.log('Edit Profile: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        isSubmiting.current = false;
        profileSnapshot.current = null;
        setLoading(false);
        dispatch(clearEditState());
        navigate(CONST.SCREENS.MAIN, {
          screen: CONST.SCREENS.DASHBOARD.PROFILE,
        });
      } else if (status === CONST.RESPONSES.FAILED) {
        isSubmiting.current = false;
        if (profileSnapshot.current) {
          dispatch(updateProfile(profileSnapshot.current));
          profileSnapshot.current = null;
        }
        setLoading(false);
        ToastMessage.error(response?.message, 3500);
        dispatch(clearEditState());
        goBack();
      }
    };
    handleEditProfile();
  }, [dispatch, editProfileRes]);

  /* ----------------------------------------------------------------
PHONE NUMBER CHANGE NAVIGATION
------------------------------------------------------------------- */

  const handleChange = () => {
    if (loading) return;
    navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
      phoneNumber: profileData?.phone_number,
      countryCode: profileData?.country_code,
      isChange: true,
    });
  };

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
            disabled={loading}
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
                disabled={loading}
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
              editable={!loading}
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
                disabled={loading}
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
                loading ? t(i18nKeys.BUTTONS.SAVING) : t(i18nKeys.BUTTONS.SAVE)
              }
              loading={loading}
              disabled={loading || (!changed && Boolean(fullName.trim()))}
              onPress={handleSave}
            />
          </View>
        </View>

        <ImagePickerModal
          visible={visible && !loading}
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
    marginVertical: METRICS.ms(20),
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
