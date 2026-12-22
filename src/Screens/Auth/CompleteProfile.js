import {
  Image,
  Keyboard,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import {
  GLOBAL,
  goBack,
  reduxStorage,
  replace,
  validateEmail,
  handleFailResponse,
} from '../../Helpers';
import { CONST, ICONS, IMAGES } from '../../Config';
import {
  AdaptiveScrollView,
  Button,
  DropdownInput,
  Header,
  Input,
} from '../../Components/Common';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { useDispatch } from 'react-redux';
import { setToken } from '../../Redux/Slices/AuthSlice';
import {
  useGetDistrictsQuery,
  useLoginMutation,
} from '../../Redux/APIs/authAPI';

const CompleteProfile = ({ route }) => {
  const dispatch = useDispatch();

  const {
    phoneNumber,
    countryCode,
    completedSteps = 0,
    rememberMe,
  } = route.params;
  const profileDone = completedSteps >= 2;

  const {
    data: district = [],
    isLoading: isDistrictsLoading,
    isError: isDistrictsError,
    error: districtsError,
  } = useGetDistrictsQuery();
  const [login, { isLoading: isSubmitting }] = useLoginMutation();

  /* ----------------------------------------------------------------
SCREEN STATE & REFS
------------------------------------------------------------------- */

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  const [selectedDistrict, setSelectedDistrict] = useState(null);

  const [nameError, setNameError] = useState(false);
  const [nameErrorMsg, setNameErrorMsg] = useState('');

  const [emailError, setEmailError] = useState(false);
  const [emailErrorMsg, setEmailErrorMsg] = useState('');

  const [districtError, setDistrictError] = useState(false);
  const [districtErrorMsg, setDistrictErrorMsg] = useState('');

  const emailRef = useRef(null);
  const scrollRef = useRef(null);
  const emailY = useRef(0);

  /* ----------------------------------------------------------------
DISTRICTS FETCH & REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  const buildForm = useCallback(
    (step, extra = {}) => {
      const formData = new FormData();
      formData.append('country_code', countryCode);
      formData.append('phone_number', phoneNumber);
      formData.append('step', String(step));
      Object.entries(extra).forEach(([key, val]) =>
        formData.append(key, String(val)),
      );
      return formData;
    },
    [countryCode, phoneNumber],
  );

  const finalizeBoarding = useCallback(
    async response => {
      const completedSteps = response?.data?.completed_steps ?? 0;
      if (completedSteps >= 3) {
        const token = response?.data?.token ?? GLOBAL.userToken;

        if (token) {
          GLOBAL.userToken = token;
          dispatch(setToken(token));
          if (rememberMe) {
            await reduxStorage.setItem('user-token', token);
          }
        }
        replace(CONST.SCREENS.MAIN, { screen: CONST.SCREENS.DASHBOARD.HOME });
      }
    },
    [dispatch, rememberMe],
  );

  /* ----------------------------------------------------------------
FORM INPUTS, VALIDATION & SUBMISSION
------------------------------------------------------------------- */

  const handleNameSubmit = useCallback(() => {
    emailRef?.current?.focus();
  }, []);

  const handleEmailFocus = useCallback(() => {
    scrollRef.current?.scrollTo({ y: emailY.current, animated: true });
  }, []);

  const handleNameChange = useCallback(
    text => {
      setFullName(text);
      if (nameError) {
        setNameError(false);
        setNameErrorMsg('');
      }
    },
    [nameError],
  );

  const handleEmailChange = useCallback(
    text => {
      setEmail(text);
      if (emailError) {
        setEmailError(false);
        setEmailErrorMsg('');
      }
    },
    [emailError],
  );

  const handleDistrictChange = useCallback(
    item => {
      setSelectedDistrict(item.value);
      if (districtError) {
        setDistrictError(false);
        setDistrictErrorMsg('');
      }
    },
    [districtError],
  );

  const handleContinue = useCallback(async () => {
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

    if (!isValid || isSubmitting) return;

    try {
      let response;

      if (profileDone) {
        response = await login(
          buildForm(3, { district_id: selectedDistrict }),
        ).unwrap();
      } else {
        response = await login(
          buildForm(2, {
            full_name: fullName.trim(),
            email_id: email.trim(),
          }),
        ).unwrap();

        const doneSteps = response?.data?.completed_steps ?? 0;
        if (doneSteps === 2) {
          response = await login(
            buildForm(3, { district_id: selectedDistrict }),
          ).unwrap();
        }
      }

      await finalizeBoarding(response);
    } catch (error) {
      handleFailResponse(error?.data ?? error);
    }
  }, [
    buildForm,
    email,
    finalizeBoarding,
    fullName,
    isSubmitting,
    login,
    profileDone,
    selectedDistrict,
  ]);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeView}>
        <KeyboardAvoidingView
          style={styles.safeView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <AdaptiveScrollView
            ref={scrollRef}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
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
              logoStyles={styles.logoStyles}
            />

            <View style={styles.formContainer}>
              <Input
                label={t(i18nKeys.LABELS.FULL_NAME)}
                labelStyles={styles.labelStyles}
                placeholder={t(i18nKeys.PLACEHOLDERS.FULL_NAME)}
                iconSource={ICONS.USERNAME}
                iconStyle={styles.iconStyle}
                value={fullName}
                onChangeText={handleNameChange}
                onSubmitEditing={handleNameSubmit}
                error={nameError}
                erroMessage={nameErrorMsg}
                rowStyles={styles.rowStyle}
                capitalize={true}
                returnKeyType="next"
              />

              <View
                onLayout={e => {
                  emailY.current = e.nativeEvent.layout.y;
                }}
              >
                <Input
                  ref={emailRef}
                  onFocus={handleEmailFocus}
                  label={t(i18nKeys.LABELS.EMAIL)}
                  labelStyles={styles.labelStyles}
                  placeholder={t(i18nKeys.PLACEHOLDERS.EMAIL)}
                  iconSource={ICONS.EMAIL}
                  value={email}
                  onChangeText={handleEmailChange}
                  keyboardType="email-address"
                  error={emailError}
                  erroMessage={emailErrorMsg}
                  rowStyles={styles.rowStyle}
                />
              </View>

              <DropdownInput
                containerStyles={styles.dropdownInput}
                label={t(i18nKeys.LABELS.DISTRICT)}
                labelStyles={styles.labelStyles}
                placeholder={t(i18nKeys.PLACEHOLDERS.DISTRICT)}
                iconSource={ICONS.SEARCH}
                value={selectedDistrict}
                data={district}
                onChange={handleDistrictChange}
                error={districtError}
                errorMessage={districtErrorMsg}
              />
            </View>

            <View style={styles.footerContainer}>
              <Button
                title={
                  isSubmitting
                    ? t(i18nKeys.BUTTONS.SAVING)
                    : t(i18nKeys.BUTTONS.CONTINUE)
                }
                loading={isSubmitting}
                onPress={handleContinue}
              />
            </View>
          </AdaptiveScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default CompleteProfile;

const styles = StyleSheet.create({
  safeView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingLeft: METRICS.ms(20),
  },
  backButton: {
    //marginBottom: METRICS.ms(10),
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
    fontSize: Typography.fontSizes.fs16,
    color: COLORS.TEXT_PRIMARY,
    marginBottom: METRICS.ms(6),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(19),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  formContainer: {
    width: '100%',
  },
  footerContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: METRICS.s(78),
    paddingRight: METRICS.ms(12),
  },
  rowStyle: {
    marginBottom: METRICS.s(12),
  },
  containerStyle: {
    marginBottom: METRICS.s(62),
    marginTop: METRICS.ms(10),
  },
  labelStyles: {
    marginLeft: METRICS.ms(14),
    marginBottom: METRICS.ms(12),
  },
  dropdownInput: {
    width: '88%',
    marginLeft: METRICS.ms(10),
  },
  iconStyle: {
    width: METRICS.ms(24),
    height: METRICS.ms(24),
    marginLeft: METRICS.ms(2),
  },
  logoStyles: {
    paddingRight: METRICS.ms(14),
  },
});
