import {
  Alert,
  Image,
  ImageBackground,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { goBack, navigate } from '../../Helpers';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONST, ICONS } from '../../Config';
import { Input, Button } from '../../Components/Common';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearEditState,
  editProfileRequest,
  getProfileRequest,
} from '../../Redux/Slices/ProfileSlice';

const EditProfile = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { editProfileRes, getProfileRes } = useSelector(state => state.profile);
  const profileData = getProfileRes?.response;

  // Screen States
  const [fullName, setFullName] = useState('Adam Smith');
  const [district, setDistrict] = useState('M8');
  const [phoneNumber, setPhoneNumber] = useState('1234567890');
  const [loading, setLoading] = useState(false);

  const [profileUri, setProfileUrl] = useState(null);

  useEffect(() => {
    dispatch(getProfileRequest());
  }, [dispatch]);

  //console.log('Districts: ', profileData);

  useEffect(() => {
    if (profileData) {
      setFullName(profileData?.full_name || '');
      setDistrict(profileData?.districts?.[0]?.district || null);
      setPhoneNumber(profileData?.phone_number);
      if (profileData?.profile_image) {
        setProfileUrl(profileData.profile_image);
      }
    }
  }, [profileData]);

  const handleImagePick = () => {
    Keyboard.dismiss();
    const options = {
      width: 40,
      height: 400,
      cropping: true,
      cropperCircleOverlay: true,
      compressImageQuality: 0.8,
      mediaType: 'photo',
    };

    const openCamera = () => {
      ImageCropPicker.openCamera(options)
        .then(image => {
          setProfileUrl(image.path);
        })
        .catch(error => {
          if (error.code !== 'E_PICKER_CANCELLED') {
            console.log('Camera Error: ', error);
          }
        });
    };

    const openGallery = () => {
      ImageCropPicker.openPicker(options)
        .then(image => {
          setProfileUrl(image.path);
        })
        .catch(error => {
          if (error.code !== 'E_PICKER_CANCELLED') {
            console.log('Gallery Error: ', error);
          }
        });
    };
  };

  const handleSave = () => {
    Keyboard.dismiss();
    setLoading(true);
    const formData = new FormData();
    formData.append('full_name', fullName);
    formData.append('email', profileData?.email_id);
    if (profileUri && profileUri?.startsWith('file://')) {
      formData.append('profile_image', {
        uri: profileUri,
        type: 'image/jpeg',
        name: 'profile.png',
      });
    }
    dispatch(editProfileRequest(formData));
  };

  useEffect(() => {
    const handleEditProfile = () => {
      if (!editProfileRes) return;

      const { status, response } = editProfileRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        setLoading(false);
        dispatch(getProfileRequest());
        dispatch(clearEditState());
        goBack();
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        dispatch(clearEditState());
        Alert.alert('Error', response?.message);
        return;
      }
    };
    handleEditProfile();
  }, [editProfileRes]);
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
              source={
                profileUri ? { uri: profileUri } : ICONS.PROFILE_PLACEHOLDER
              }
              resizeMode="cover"
              style={styles.avatarImage}
            />
            <TouchableOpacity
              style={styles.cameraBadge}
              activeOpacity={0.8}
              onPress={handleImagePick}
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
          />

          <Input
            label={t(i18nKeys.LABELS.DISTRICT)}
            value={district}
            onChangeText={setDistrict}
            rowStyles={styles.inputRow}
            editable={false}
          />

          <View style={styles.phoneInputWrapper}>
            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              value={phoneNumber}
              editable={false}
            />
            <TouchableOpacity
              style={styles.changeButton}
              activeOpacity={0.8}
              onPress={() =>
                navigate(CONST.SCREENS.PROFILE.CHANGE_NUMBER, {
                  phone: phoneNumber,
                })
              }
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
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default EditProfile;

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeContainer: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: METRICS.ms(10),
    marginBottom: METRICS.ms(10),
  },
  backButton: {
    width: METRICS.s(25),
    height: METRICS.s(25),
    justifyContent: 'center',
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
    marginVertical: METRICS.ms(16),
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
    bottom: -8,
    right: -2,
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
    marginBottom: METRICS.s(16),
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
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.PRIMARY,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  footerContainer: {
    width: '100%',
    marginTop: 'auto',
    marginBottom: METRICS.ms(20),
    alignItems: 'center',
  },
});
