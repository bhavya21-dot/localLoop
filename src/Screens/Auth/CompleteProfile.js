import {
  Alert,
  Image,
  Keyboard,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import {
  GLOBAL,
  goBack,
  reduxStorage,
  replace,
  validateEmail,
} from '../../Helpers';
import { CONST, ICONS, IMAGES } from '../../Config';
import { Button, DropdownInput, Header, Input } from '../../Components/Common';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { useDispatch, useSelector } from 'react-redux';
import {
  getDistrictRequest,
  loginRequest,
  setToken,
} from '../../Redux/Slices/AuthSlice';

const CompleteProfile = ({ route }) => {
  const { t } = useTranslation();
  const {
    phoneNumber,
    countryCode,
    completedSteps = 0,
    rememberMe,
  } = route.params;
  const lastStep = useRef(null);
  const profileDone = completedSteps >= 2;
  const dispatch = useDispatch();
  const { districtRes, loginRes } = useSelector(state => state.auth);

  // Screen States
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  //console.log('Selected District: ', selectedDistrict);

  // Individual Field Error States
  const [nameError, setNameError] = useState(false);
  const [nameErrorMsg, setNameErrorMsg] = useState('');

  const [emailError, setEmailError] = useState(false);
  const [emailErrorMsg, setEmailErrorMsg] = useState('');

  const [districtError, setDistrictError] = useState(false);
  const [districtErrorMsg, setDistrictErrorMsg] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dispatch(getDistrictRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!districtRes) return;

    const { response, status } = districtRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      const list = response?.data || [];
      const options = list.map(item => ({
        label: item.district,
        value: item.id,
      }));
      setDistrict(options);
    }
  }, [districtRes]);

  const submit = (step, extra = {}) => {
    lastStep.current = step;
    const formData = new FormData();
    formData.append('country_code', countryCode);
    formData.append('phone_number', phoneNumber);
    formData.append('step', String(step));
    Object.entries(extra).forEach(([key, val]) =>
      formData.append(key, String(val)),
    );
    dispatch(loginRequest(formData));
  };

  useEffect(() => {
    const login = async () => {
      if (!loginRes || !loading) return;

      const { response, status } = loginRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        const doneSteps = response?.data?.completed_steps;

        if (completedSteps >= 3) {
          setLoading(false);
          if (GLOBAL.userToken) {
            dispatch(setToken(GLOBAL.userToken));
            if (rememberMe) {
              await reduxStorage.setItem('user-token', GLOBAL.userToken);
            }
          }
          replace(CONST.SCREENS.MAIN, { screen: CONST.SCREENS.DASHBOARD.HOME });
        } else if (doneSteps === 2 && lastStep.current === 2) {
          submit(3, { district_id: selectedDistrict });
        }
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        const message =
          typeof response === 'string'
            ? response
            : response?.message ||
              response?.error ||
              'Something went wrong. Please try again.';
        Alert.alert('Something went wrong', message);
        return;
      }
    };
    login();
  }, [loginRes]);

  const handleContinue = () => {
    Keyboard.dismiss();

    let isValid = true;

    if (!profileDone) {
      if (!fullName.trim()) {
        setNameError(true);
        setNameErrorMsg(t(i18nKeys.ERROR.FULLNAME_ERROR));
        isValid = false;
      } else {
        setNameError(false);
        setNameErrorMsg('');
      }

      if (!email.trim()) {
        setEmailError(true);
        setEmailErrorMsg(t(i18nKeys.ERROR.EMAIL_ERROR));
        isValid = false;
      } else if (!validateEmail(email)) {
        setEmailError(true);
        setEmailErrorMsg(t(i18nKeys.ERROR.VALIDATE_EMAIL));
        isValid = false;
      } else {
        setEmailError(false);
        setEmailErrorMsg('');
      }
    }

    if (!selectedDistrict) {
      setDistrictError(true);
      setDistrictErrorMsg(t(i18nKeys.ERROR.DISTRICT_VALIDATION));
      isValid = false;
    } else {
      setDistrictError(false);
      setDistrictErrorMsg('');
    }

    if (!isValid) return;

    setLoading(true);
    if (profileDone) {
      submit(3, { district_id: selectedDistrict });
    } else {
      submit(2, { full_name: fullName.trim(), email_id: email.trim() });
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeView}>
        <View style={styles.container}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goBack}
            activeOpacity={0.8}
          >
            <View style={styles.backArrowCircle}>
              <Image
                source={ICONS.BACK_BLUE}
                resizeMode="cover"
                style={styles.backIcon}
              />
            </View>
          </TouchableOpacity>

          <Header
            isLogo={true}
            logo={IMAGES.LOGIN_LOGO}
            title={t(i18nKeys.TEXTS.COMPLETE_PROFILE)}
            subtitle={t(i18nKeys.TEXTS.COMPLETE_PROFILE_SUBTITLE)}
            containerStyles={styles.containerStyle}
          />

          <View style={styles.formContainer}>
            <Input
              label={t(i18nKeys.LABELS.FULL_NAME)}
              placeholder={t(i18nKeys.PLACEHOLDERS.FULL_NAME)}
              iconSource={ICONS.USERNAME}
              value={fullName}
              onChangeText={text => {
                setFullName(text);
                if (nameError) {
                  setNameError(false);
                  setNameErrorMsg('');
                }
              }}
              error={nameError}
              erroMessage={nameErrorMsg}
              rowStyles={styles.rowStyle}
              capitalize={true}
            />

            <Input
              label={t(i18nKeys.LABELS.EMAIL)}
              placeholder={t(i18nKeys.PLACEHOLDERS.EMAIL)}
              iconSource={ICONS.EMAIL}
              value={email}
              onChangeText={text => {
                setEmail(text);
                if (emailError) {
                  setEmailError(false);
                  setEmailErrorMsg('');
                }
              }}
              keyboardType="email-address"
              error={emailError}
              erroMessage={emailErrorMsg}
              rowStyles={styles.rowStyle}
            />

            <DropdownInput
              label={t(i18nKeys.LABELS.DISTRICT)}
              placeholder={t(i18nKeys.PLACEHOLDERS.DISTRICT)}
              iconSource={ICONS.SEARCH}
              value={selectedDistrict}
              data={district}
              onChange={item => {
                setSelectedDistrict(item.value);
                if (districtError) {
                  setDistrictError(false);
                  setDistrictErrorMsg('');
                }
              }}
              error={districtError}
              errorMessage={districtErrorMsg}
            />
          </View>

          <View style={styles.footerContainer}>
            <Button
              title={
                loading
                  ? t(i18nKeys.BUTTONS.SAVING)
                  : t(i18nKeys.BUTTONS.CONTINUE)
              }
              loading={loading}
              onPress={handleContinue}
            />
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default CompleteProfile;

const styles = StyleSheet.create({
  safeView: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  container: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
    paddingVertical: METRICS.ms(20),
  },
  backButton: {
    marginBottom: METRICS.ms(10),
  },
  backArrowCircle: {
    width: METRICS.s(40),
    height: METRICS.s(40),
    borderRadius: METRICS.s(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    width: '100%',
    height: '100%',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: METRICS.ms(20),
  },
  logoWrapper: {
    width: '100%',
    height: METRICS.s(60),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(15),
  },
  logoImage: {
    width: '70%',
    height: '100%',
  },
  title: {
    fontSize: Typography.fontSizes.fs18,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(6),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  formContainer: {
    width: '100%',
  },
  footerContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: METRICS.ms(10),
  },
  rowStyle: {
    marginBottom: METRICS.s(10),
  },
  containerStyle: {
    marginBottom: METRICS.s(60),
  },
});
