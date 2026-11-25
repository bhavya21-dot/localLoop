import {
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import {
  goBack,
  navigate,
  replace,
  ToastMessage,
  uploadImage,
} from '../../../Helpers';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONST, ICONS } from '../../../Config';
import { Input, Button } from '../../../Components/Common';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearEditState,
  editProfileRequest,
  getProfileRequest,
} from '../../../Redux/Slices/ProfileSlice';
import { ImagePickerModal } from '../../../Components/Modals';
import { resendOtpRequest } from '../../../Redux/Slices/AuthSlice';

const EditProfile = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { editProfileRes, getProfileRes } = useSelector(state => state.profile);
  const profileData = getProfileRes?.response;
  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;

  // Screen States
  const [fullName, setFullName] = useState('');
  const [district, setDistrict] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileUri, setProfileUrl] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [visible, setVisible] = useState(false);
  const IMAGE_URL = masterData?.mediaBaseUrl?.baseUrl;
  const imageSource =
    profileUri && profileUri !== 'null'
      ? { uri: profileUri }
      : ICONS.PROFILE_PLACEHOLDER;

  /* ----------------------------------------------------------------
PROFILE DATA
------------------------------------------------------------------- */

  useEffect(() => {
    if (profileData) {
      setFullName(profileData?.full_name);
      setDistrict(profileData?.districts?.[0]?.district || null);
      setPhoneNumber(profileData?.phone_number);
      if (profileData?.profile_image && profileData.profile_image !== 'null') {
        const imageName = profileData.profile_image;
        const imageUrl = /^https?:\/\//i.test(imageName)
          ? imageName
          : `${IMAGE_URL}profile-image/${imageName.replace(/^\/+/, '')}`;
        setProfileUrl(imageUrl);
      } else {
        setProfileUrl(null);
      }
    }
  }, [profileData]);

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
    Keyboard.dismiss();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('full_name', fullName);
      formData.append('email', profileData?.email_id);

      if (selectedImage?.path) {
        const fileName = await uploadImage({
          image: selectedImage,
          folder: 'profile_image',
          config: masterData?.config,
          media: masterData?.mediaBaseUrl,
        });
        formData.append('profile_image', fileName);
      }
      dispatch(editProfileRequest(formData));
    } catch (e) {
      setLoading(false);
      ToastMessage.error(t(i18nKeys.ERROR.IMAGE_FAILED), 2000);
    }
  };
  useEffect(() => {
    const handleEditProfile = () => {
      if (!editProfileRes) return;

      const { status, response } = editProfileRes;
      console.log('Edit Profile: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        setLoading(false);
        dispatch(getProfileRequest());
        dispatch(clearEditState());
        replace(CONST.SCREENS.MAIN, {
          screen: CONST.SCREENS.DASHBOARD.PROFILE,
        });
      } else if (status === CONST.RESPONSES.FAILED) {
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
    navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
      phone: phoneNumber,
      countryCode: profileData?.country_code,
      isChange: true,
    });
    // const formData = new FormData();
    // formData.append('country_code', profileData?.country_code);
    // formData.append('phone_number', phoneNumber);
    // formData.append('step', '1');
    // dispatch(loginRequest(formData));
    dispatch(resendOtpRequest());
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeContainer}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goBack}
            activeOpacity={0.8}
          >
            <Image
              source={ICONS.BACK_BLACK}
              resizeMode="contain"
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {t(i18nKeys.HEADERS.EDIT_PROFILE)}
          </Text>
          <View style={{ width: METRICS.s(24) }} />
        </View>

        <View style={styles.avatarSection}>
          <View style={styles.avatarWrapper}>
            <Image
              source={imageSource}
              resizeMode="cover"
              style={styles.avatarImage}
            />
            <TouchableOpacity
              style={styles.cameraBadge}
              activeOpacity={0.8}
              onPress={() => {
                Keyboard.dismiss();
                setVisible(true);
              }}
            >
              <Image
                source={ICONS.CAMERA}
                resizeMode="contain"
                style={styles.cameraIcon}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formContainer}>
          <Input
            label={t(i18nKeys.LABELS.FULL_NAME)}
            value={fullName}
            capitalize={true}
            onChangeText={setFullName}
            rowStyles={styles.inputRow}
            labelStyles={styles.labelStyles}
            wrapperStyles={styles.wrapperStyles}
          />
          <Input
            label={t(i18nKeys.LABELS.DISTRICT)}
            value={district}
            onChangeText={setDistrict}
            rowStyles={styles.inputRow}
            editable={false}
            labelStyles={styles.labelStyles}
            wrapperStyles={styles.wrapperStyles}
          />
          <View style={styles.phoneInputWrapper}>
            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              value={phoneNumber}
              editable={false}
              rowStyles={styles.inputRow}
              labelStyles={styles.labelStyles}
              wrapperStyles={styles.wrapperStyles}
            />
            <TouchableOpacity
              style={styles.changeButton}
              activeOpacity={0.8}
              onPress={handleChange}
            >
              <Text style={styles.changeButtonText}>
                {t(i18nKeys.BUTTONS.CHANGE)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerContainer}>
          <Button
            title={
              loading ? t(i18nKeys.BUTTONS.SAVING) : t(i18nKeys.BUTTONS.SAVE)
            }
            loading={loading}
            onPress={handleSave}
          />
        </View>

        <ImagePickerModal
          visible={visible}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: METRICS.ms(10),
  },
  backButton: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    justifyContent: 'center',
    marginLeft: METRICS.ms(-6),
  },
  backIcon: {
    width: '100%',
    height: '100%',
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  avatarSection: {
    alignItems: 'center',
    marginVertical: METRICS.ms(20),
  },
  avatarWrapper: {
    width: METRICS.s(100),
    height: METRICS.s(100),
    borderRadius: METRICS.s(50),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.s(48),
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -16,
    right: -12,
    width: METRICS.s(40),
    height: METRICS.s(40),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIcon: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    width: '100%',
    marginTop: METRICS.ms(10),
  },
  inputRow: {
    marginBottom: METRICS.s(10),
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
  labelStyles: {
    marginLeft: METRICS.ms(12),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  wrapperStyles: {
    flex: 1,
    height: METRICS.s(24),
    marginLeft: -METRICS.ms(10),
    paddingLeft: METRICS.ms(10),
  },
});
