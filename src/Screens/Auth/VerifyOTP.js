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
import { useTranslation } from 'react-i18next';
import {
  CodeField,
  Cursor,
  useBlurOnFulfill,
  useClearByFocusCell,
} from 'react-native-confirmation-code-field';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GLOBAL, goBack, navigate, reduxStorage, replace } from '../../Helpers';
import { CONST, ICONS } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { Button, Header } from '../../Components/Common';
import { i18nKeys } from '../../i18n/locales/keys';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearOtpState,
  otpRequest,
  resendOtpRequest,
  setToken,
} from '../../Redux/Slices/AuthSlice';
import {
  clearVerifyState,
  verifyChangeNumberReq,
} from '../../Redux/Slices/ProfileSlice';

const VerifyOTP = ({ route }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const { phoneNumber, countryCode, rememberMe, changeNumber } =
    route.params || {};
  const { resendOtpRes, otpRes } = useSelector(state => state.auth);
  const { verifyChangeNumRes } = useSelector(state => state.profile);

  // Screen States
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [isResendActive, setIsResendActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const ref = useBlurOnFulfill({ value, cellCount: 4 });
  const [props, getCellOnLayoutHandler] = useClearByFocusCell({
    value,
    setValue,
  });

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
      if (!verifyChangeNumRes) return;

      const { status, response } = verifyChangeNumRes;
      console.log('Verify Changed Number: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        setLoading(false);
        replace(CONST.SCREENS.DASHBOARD.PROFILE);
        dispatch(clearVerifyState());
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        dispatch(clearVerifyState());
        const message =
          typeof response === 'string'
            ? response
            : response?.message || response?.error;
        setErrorMsg(message);
      }
    };
    verifyChangedNumber();
  }, [verifyChangeNumRes]);

  useEffect(() => {
    const checkResend = () => {
      if (!resendOtpRes) return;

      const { response, status } = resendOtpRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        setTimer(60);
        setIsResendActive(false);
      } else if (status === CONST.RESPONSES.FAILED) {
        const message =
          typeof response === 'string'
            ? response
            : response?.message || response?.error;
        setErrorMsg(message);
      }
    };
    checkResend();
  }, [resendOtpRes]);

  useEffect(() => {
    const checkOtp = async () => {
      if (!otpRes || !loading) return;

      const { response, status } = otpRes;
      console.log('OTP: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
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
        const message =
          typeof response === 'string'
            ? response
            : response?.message ||
              response?.error ||
              'OTP verification failed. Please try again.';
        setErrorMsg(message);
        dispatch(clearOtpState());
      }
    };
    checkOtp();
  }, [otpRes]);

  const handleVerify = () => {
    Keyboard.dismiss();
    if (value.length < 4) return;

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
      console.log('FormData', formData);
      dispatch(otpRequest(formData));
    }
  };

  const handleResend = () => {
    if (!isResendActive) return;
    dispatch(resendOtpRequest());
  };

  const formatTime = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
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
            <Image
              source={ICONS.BACK_BLUE}
              resizeMode="cover"
              style={styles.backArrowCircle}
            />
          </TouchableOpacity>

          <Header
            title={t(i18nKeys.TEXTS.VERIFICATION_CODE)}
            subtitle={t(i18nKeys.TEXTS.OTP_TITLE)}
          />

          <View style={styles.formContainer}>
            <Text style={styles.otpLabel}>{t(i18nKeys.LABELS.OTP)}</Text>
            <CodeField
              ref={ref}
              {...props}
              value={value}
              onChangeText={text => {
                const numericText = text.replace(/[^0-9]/g, '').slice(0, 4);
                setValue(numericText);
                if (errorMsg) setErrorMsg('');
              }}
              cellCount={4}
              rootStyle={styles.codeFieldRoot}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              renderCell={({ index, symbol, isFocused }) => (
                <View
                  key={index}
                  onLayout={getCellOnLayoutHandler(index)}
                  style={[
                    styles.cellRoot,
                    isFocused && styles.focusCell,
                    errorMsg ? styles.errorCell : null,
                  ]}
                >
                  <Text style={styles.cellText}>
                    {symbol || (isFocused ? <Cursor /> : '-')}
                  </Text>
                </View>
              )}
            />

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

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
              disabled={value.length < 4}
            />
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default VerifyOTP;

const styles = StyleSheet.create({
  safeView: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  container: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
    paddingVertical: METRICS.ms(12),
  },
  backButton: {
    marginBottom: METRICS.ms(30),
  },
  backArrowCircle: {
    width: METRICS.s(40),
    height: METRICS.s(40),
    borderRadius: METRICS.s(20),
    backgroundColor: COLORS.PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrowText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs18,
    fontWeight: 'bold',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: METRICS.ms(30),
  },
  title: {
    fontSize: Typography.fontSizes.fs20,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(8),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    fontFamily: Typography.fontFamily.Primary.Medium,
    paddingHorizontal: METRICS.ms(10),
  },
  formContainer: {
    width: '100%',
    marginBottom: METRICS.ms(30),
  },
  otpLabel: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_MUTED,
    marginBottom: METRICS.ms(10),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  codeFieldRoot: {
    marginVertical: METRICS.ms(10),
    justifyContent: 'space-between',
  },
  cellRoot: {
    width: METRICS.s(65),
    height: METRICS.s(50),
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
    fontSize: Typography.fontSizes.fs20,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    textAlign: 'center',
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: METRICS.ms(20),
  },
  resendText: {
    color: COLORS.PRIMARY,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  resendTextDisabled: {
    color: COLORS.TEXT_LIGHT,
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
    marginVertical: METRICS.ms(20),
  },
  errorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
