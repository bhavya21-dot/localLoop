import {
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { t } from 'i18next';
import {
  CodeField,
  Cursor,
  useBlurOnFulfill,
  useClearByFocusCell,
} from 'react-native-confirmation-code-field';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GLOBAL,
  goBack,
  handleFailResponse,
  navigate,
  reduxStorage,
  replace,
  ToastMessage,
} from '../../Helpers';
import { CONST, ICONS } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { AdaptiveScrollView, Button, Header } from '../../Components/Common';
import { i18nKeys } from '../../i18n/locales/keys';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import {
  clearOtpState,
  clearResend,
  otpRequest,
  resendOtpRequest,
  setToken,
} from '../../Redux/Slices/AuthSlice';
import {
  clearVerifyState,
  updateProfile,
  verifyChangeNumberReq,
} from '../../Redux/Slices/ProfileSlice';

/* ----------------------------------------------------------------
CONSTANTS & FORMATTING HELPERS
------------------------------------------------------------------- */

const OTP_CELL_COUNT = 4;
const RESEND_TIMER_SECONDS = 60;

const formatTime = seconds => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')}`;
};

const VerifyOTP = ({ route }) => {
  const dispatch = useDispatch();

  const { phoneNumber, countryCode, rememberMe, changeNumber, isChange } =
    route.params || {};

  const { resendOtpRes, otpRes } = useSelector(state => state.auth);
  const { verifyChangeNumRes } = useSelector(state => state.profile);

  /* ----------------------------------------------------------------
SCREEN STATE & CODE FIELD HOOKS
------------------------------------------------------------------- */

  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(RESEND_TIMER_SECONDS);
  const [isResendActive, setIsResendActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const ref = useBlurOnFulfill({ value, cellCount: OTP_CELL_COUNT });
  const hasRequestedChangeOtp = useRef(false);
  const [props, getCellOnLayoutHandler] = useClearByFocusCell({
    value,
    setValue,
  });

  useFocusEffect(
    useCallback(() => {
      setLoading(false);
      setErrorMsg('');
    }, []),
  );

  /* ----------------------------------------------------------------
COUNTDOWN & REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  useEffect(() => {
    if (!isChange || hasRequestedChangeOtp.current) return;

    hasRequestedChangeOtp.current = true;
    dispatch(clearResend());
    dispatch(resendOtpRequest());
  }, [dispatch, isChange]);

  useEffect(() => {
    let interval = null;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else {
      setIsResendActive(true);
    }
    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    const verifyChangedNumber = () => {
      if (
        !verifyChangeNumRes ||
        verifyChangeNumRes.status === CONST.RESPONSES.NULL
      )
        return;

      const { status, response } = verifyChangeNumRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        setLoading(false);
        dispatch(
          updateProfile({
            phone_number: phoneNumber,
            ...(countryCode ? { country_code: countryCode } : {}),
          }),
        );
        dispatch(clearVerifyState());
        navigate(CONST.SCREENS.MAIN, {
          screen: CONST.SCREENS.DASHBOARD.PROFILE,
        });
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        dispatch(clearVerifyState());
        handleFailResponse(response);
        setErrorMsg(response?.message || '');
      }
    };
    verifyChangedNumber();
  }, [verifyChangeNumRes, dispatch, phoneNumber, countryCode]);

  useEffect(() => {
    const checkResend = () => {
      if (!resendOtpRes) return;

      const { response, status } = resendOtpRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        setValue('');
        setTimer(RESEND_TIMER_SECONDS);
        setIsResendActive(false);
        if (!isChange) {
          ToastMessage.success(t(i18nKeys.TOAST.NEW_OTP), 3500);
        }
        dispatch(clearResend());
      } else if (status === CONST.RESPONSES.FAILED) {
        handleFailResponse(response);
        setErrorMsg(response?.message || '');
        dispatch(clearResend());
      }
    };
    checkResend();
  }, [dispatch, isChange, resendOtpRes]);

  useEffect(() => {
    const checkOtp = async () => {
      if (!otpRes || !loading || changeNumber) return;

      const { response, status } = otpRes;
      //console.log('Verify OTP: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        if (isChange) {
          setLoading(false);
          dispatch(clearOtpState());
          navigate(CONST.SCREENS.PROFILE.CHANGE_NUMBER, {
            phone: phoneNumber,
          });
          return;
        }
        setLoading(false);
        const completedSteps = response?.data?.completed_steps ?? 0;
        if (completedSteps >= 3) {
          if (GLOBAL.userToken) {
            dispatch(setToken(GLOBAL.userToken));
            if (rememberMe) {
              await reduxStorage.setItem('user-token', GLOBAL.userToken);
            }
          }
          replace(CONST.SCREENS.MAIN, { screen: CONST.SCREENS.DASHBOARD.HOME });
          dispatch(clearOtpState());
        } else {
          navigate(CONST.SCREENS.AUTH.COMPLETE_PROFILE, {
            phoneNumber: phoneNumber,
            countryCode: countryCode,
            completedSteps: completedSteps,
            rememberMe: rememberMe,
          });
          dispatch(clearOtpState());
        }
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        handleFailResponse(response);
        setErrorMsg(response?.message || '');
        dispatch(clearOtpState());
      }
    };
    checkOtp();
  }, [
    countryCode,
    dispatch,
    isChange,
    loading,
    otpRes,
    phoneNumber,
    rememberMe,
  ]);

  /* ----------------------------------------------------------------
OTP INPUT, VERIFY & RESEND HANDLERS
------------------------------------------------------------------- */

  const handleCodeChange = useCallback(
    text => {
      const numericText = text.replace(/[^0-9]/g, '').slice(0, OTP_CELL_COUNT);
      setValue(numericText);
      if (errorMsg) setErrorMsg('');
    },
    [errorMsg],
  );

  const handleVerify = useCallback(() => {
    Keyboard.dismiss();
    if (value.length < OTP_CELL_COUNT) return;

    setLoading(true);
    setErrorMsg('');

    if (changeNumber) {
      const formData = new FormData();
      formData.append('type', 'phone');
      formData.append('country_code', countryCode);
      formData.append('phone_number', phoneNumber);
      formData.append('otp_code', value);

      dispatch(verifyChangeNumberReq(formData));
    } else {
      const formData = new FormData();
      formData.append('otp_type', 'phone');
      formData.append('otp_code', value);
      dispatch(otpRequest(formData));
    }
  }, [changeNumber, countryCode, dispatch, phoneNumber, value]);

  const handleResend = useCallback(() => {
    if (!isResendActive) return;
    dispatch(resendOtpRequest());
  }, [dispatch, isResendActive]);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeView}>
        <AdaptiveScrollView keyboardShouldPersistTaps="handled">
          <View style={styles.container}>
            <TouchableOpacity
              style={isChange ? styles.backChange : styles.backButton}
              onPress={goBack}
              activeOpacity={0.8}
            >
              <Image
                source={isChange ? ICONS.BACK_BLACK : ICONS.BACK_BLUE}
                resizeMode="cover"
                style={isChange ? styles.backIcon : styles.backArrowCircle}
              />
            </TouchableOpacity>

            <Header
              title={t(i18nKeys.TEXTS.VERIFICATION_CODE)}
              subtitle={t(i18nKeys.TEXTS.OTP_TITLE)}
              containerStyles={styles.header}
            />

            <View style={styles.formContainer}>
              <Text style={styles.otpLabel}>{t(i18nKeys.LABELS.OTP)}</Text>
              <CodeField
                ref={ref}
                {...props}
                value={value}
                onChangeText={handleCodeChange}
                cellCount={OTP_CELL_COUNT}
                rootStyle={styles.codeFieldRoot}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoFocus
                renderCell={({ index, symbol, isFocused }) => {
                  const hasValueOrFocus = Boolean(symbol) || isFocused;
                  return (
                    <View
                      key={index}
                      onLayout={getCellOnLayoutHandler(index)}
                      style={[
                        styles.cellRoot,
                        hasValueOrFocus && styles.focusCell,
                        errorMsg ? styles.errorCell : null,
                      ]}
                    >
                      <Text style={styles.cellText}>
                        {symbol || (isFocused ? <Cursor /> : '-')}
                      </Text>
                    </View>
                  );
                }}
              />

              {errorMsg ? (
                <Text style={styles.errorText}>{errorMsg}</Text>
              ) : null}

              <View style={styles.resendContainer}>
                <TouchableOpacity
                  onPress={handleResend}
                  disabled={!isResendActive}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.resendText,
                      !isResendActive && styles.resendTextDisabled,
                    ]}
                  >
                    {t(i18nKeys.BUTTONS.RESEND_CODE)}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.timerText}>{formatTime(timer)}</Text>
              </View>
            </View>

            <View style={styles.footerContainer}>
              <Button
                title={
                  loading
                    ? t(i18nKeys.BUTTONS.VERIFYING)
                    : t(i18nKeys.BUTTONS.VERIFY_NOW)
                }
                loading={loading}
                onPress={handleVerify}
                disabled={value.length < OTP_CELL_COUNT}
              />
            </View>
          </View>
        </AdaptiveScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default VerifyOTP;

const styles = StyleSheet.create({
  safeView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(24),
  },
  backButton: {
    marginBottom: METRICS.ms(30),
  },
  backChange: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    justifyContent: 'center',
    marginLeft: METRICS.ms(-6),
    marginBottom: METRICS.ms(30),
    marginTop: METRICS.ms(10),
  },
  backIcon: {
    width: '100%',
    height: '100%',
  },
  backArrowCircle: {
    width: METRICS.s(40),
    height: METRICS.s(40),
    borderRadius: METRICS.s(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    marginTop: -METRICS.s(20),
    marginBottom: METRICS.ms(65),
  },
  formContainer: {
    width: '100%',
  },
  otpLabel: {
    fontSize: Typography.fontSizes.fs11,
    color: COLORS.TEXT_MUTED,
    marginBottom: METRICS.ms(10),
    lineHeight: METRICS.ms(32),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    marginLeft: METRICS.ms(10),
  },
  codeFieldRoot: {
    justifyContent: 'space-between',
    marginLeft: METRICS.ms(10),
  },
  cellRoot: {
    width: METRICS.s(48),
    height: METRICS.s(32),
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.BORDER,
    backgroundColor: 'transparent',
  },
  focusCell: {
    borderBottomColor: COLORS.PRIMARY,
  },
  errorCell: {
    borderBottomColor: COLORS.RED,
  },
  cellText: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: METRICS.ms(46),
  },
  resendText: {
    color: COLORS.PRIMARY,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  resendTextDisabled: {
    color: COLORS.TEXT_MUTED,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  timerText: {
    color: COLORS.TEXT_MUTED,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    marginLeft: METRICS.ms(4),
  },
  footerContainer: {
    width: '100%',
    alignItems: 'center',
    marginVertical: METRICS.ms(38),
  },
  errorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    marginTop: METRICS.ms(10),
    marginLeft: METRICS.ms(10),
  },
});
