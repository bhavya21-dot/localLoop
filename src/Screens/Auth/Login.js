import {
  Image,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { Button, Header, Input } from '../../Components/Common';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { CONST, ICONS, IMAGES } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { i18nKeys } from '../../i18n/locales/keys';
import { t } from 'i18next';
import {
  GLOBAL,
  handleFailResponse,
  navigate,
  ToastMessage,
  validatePhone,
} from '../../Helpers';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import ModalToastHost from '../../Components/Common/ModalToastHost';
import {
  useLazyRefreshTokenQuery,
  useLoginMutation,
} from '../../Redux/APIs';
import { setToken } from '../../Redux/Slices/AuthSlice';

const Login = () => {
  const dispatch = useDispatch();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [viewportHeight, setViewportHeight] = useState(0);

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [triggerRefreshToken, { isFetching: isRefreshingToken }] =
    useLazyRefreshTokenQuery();

  const { refreshRes, updateRes, masterDetails } = useSelector(
    state => state.auth,
  );

  const isCompact =
    (viewportHeight || height - insets.top - insets.bottom) < 720;

  /* ----------------------------------------------------------------
SCREEN STATE & REFS
------------------------------------------------------------------- */

  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [callingCode, setCallingCode] = useState('91');
  const [rememberMe, setRememberMe] = useState(false);
  const [agreed, setAgreed] = useState(true);

  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [agreedError, setAgreedError] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState('');
  const [webViewTitle, setWebViewTitle] = useState('');

  const hasShownStartupApiError = useRef(false);

  /* ----------------------------------------------------------------
FOCUS RESET & REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  useFocusEffect(
    useCallback(() => {
      setHasError(false);
      setAgreedError(false);
      setErrorMsg('');
    }, []),
  );

  useEffect(() => {
    const startupApiFailed = [refreshRes, updateRes, masterDetails].some(
      result => result?.status === CONST.RESPONSES.FAILED,
    );

    if (startupApiFailed && !hasShownStartupApiError.current) {
      hasShownStartupApiError.current = true;
      ToastMessage.error(t(i18nKeys.ERROR.NO_SERVICE), 2500);
    }
  }, [masterDetails, refreshRes, updateRes]);

  /* ----------------------------------------------------------------
FORM INPUTS, LEGAL MODAL & SUBMISSION
------------------------------------------------------------------- */

  const openLink = useCallback((title, url) => {
    setWebViewTitle(title);
    setWebViewUrl(url);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
  }, []);

  const handlePhoneChange = useCallback(
    text => {
      setPhoneNumber(text);
      if (hasError) {
        setHasError(false);
        setErrorMsg('');
      }
    },
    [hasError],
  );

  const handleSelectCountry = useCallback(country => {
    setCountryCode(country.code);
    setCallingCode(country.dial_code.replace('+', ''));
    setHasError(false);
    setErrorMsg('');
  }, []);

  const handleToggleRememberMe = useCallback(() => {
    setRememberMe(prev => !prev);
  }, []);

  const handleToggleAgreed = useCallback(() => {
    setAgreed(prev => {
      const nextAgreed = !prev;
      if (nextAgreed && agreedError) {
        setAgreedError(false);
      }
      return nextAgreed;
    });
  }, [agreedError]);

  const handleContinue = useCallback(async () => {
    Keyboard.dismiss();
    const validation = validatePhone(countryCode, phoneNumber);

    if (!phoneNumber) {
      setHasError(true);
      setErrorMsg(t(i18nKeys.ERROR.NO_PHONE));
      return;
    }

    if (!validation.isValid) {
      setHasError(true);
      setErrorMsg(t(i18nKeys.ERROR.INVALID_PHONE));
      return;
    }
    if (!agreed) {
      setAgreedError(true);
      ToastMessage.error(t(i18nKeys.TOAST.AGREE), 4000);
      return;
    }

    setErrorMsg('');
    setHasError(false);
    setAgreedError(false);

    const formData = new FormData();
    formData.append('country_code', `+${callingCode}`);
    formData.append('phone_number', phoneNumber);
    formData.append('step', '1');

    try {
      if (!GLOBAL.refreshToken) {
        await triggerRefreshToken().unwrap();
      }
      if (!GLOBAL.refreshToken) {
        throw new Error('Authorization token is missing.');
      }

      const response = await login(formData).unwrap();
      const otpToken = response?.data?.token ?? response?.token;

      if (otpToken) {
        GLOBAL.userToken = otpToken;
        dispatch(setToken(otpToken));
      }

      navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
        phoneNumber,
        countryCode: `+${callingCode}`,
        rememberMe,
      });
    } catch (error) {
      const payload = error?.data ?? error;
      const message =
        payload?.message ||
        payload?.error ||
        (typeof payload === 'string'
          ? payload
          : t(i18nKeys.ERROR.NO_SERVICE));
      setHasError(true);
      setErrorMsg(message);
      handleFailResponse(payload);
    }
  }, [
    agreed,
    callingCode,
    countryCode,
    dispatch,
    login,
    phoneNumber,
    rememberMe,
    triggerRefreshToken,
  ]);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView
        style={styles.safeView}
        onLayout={event => {
          const nextHeight = event.nativeEvent.layout.height;
          setViewportHeight(current =>
            current === nextHeight ? current : nextHeight,
          );
        }}
      >
        <View style={[styles.container, isCompact && styles.compactContainer]}>
          <Header
            isLogo={true}
            title={t(i18nKeys.TEXTS.JOIN)}
            subtitle={t(i18nKeys.TEXTS.SUBTITLE)}
            logo={IMAGES.LOGIN_LOGO}
            containerStyles={isCompact && styles.compactHeader}
            logoContainerStyles={isCompact && styles.compactLogo}
          />
          <View style={[styles.formContainer, isCompact && styles.compactForm]}>
            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              placeholder={t(i18nKeys.PLACEHOLDERS.PHONE_NUMBER)}
              iconSource={ICONS.PHONE}
              isPhone={true}
              value={phoneNumber}
              onChangeText={handlePhoneChange}
              countryCode={countryCode}
              callingCode={callingCode}
              onSelectCountry={handleSelectCountry}
              error={hasError}
              erroMessage={errorMsg}
              errorTextStyles={{ marginLeft: METRICS.s(62) }}
            />
            <View style={styles.checkboxWrapper}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={handleToggleRememberMe}
                activeOpacity={0.8}
              >
                <Image
                  source={rememberMe ? ICONS.CHECKBOX : ICONS.UNCHECKBOX}
                  resizeMode="cover"
                  style={styles.checkbox}
                />
                <Text style={styles.checkboxLabel}>
                  {t(i18nKeys.TEXTS.REMEMBER_ME)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={handleToggleAgreed}
                activeOpacity={0.8}
              >
                <Image
                  source={agreed ? ICONS.CHECKBOX : ICONS.UNCHECKBOX}
                  resizeMode="cover"
                  style={styles.checkbox}
                />
                <Text
                  style={[
                    styles.termsLabel,
                    agreedError && { color: COLORS.RED },
                  ]}
                >
                  {t(i18nKeys.TEXTS.AGREEMENT)}{' '}
                  <Text
                    style={[
                      styles.linkText,
                      agreedError && { color: COLORS.RED },
                    ]}
                    onPress={() =>
                      openLink(
                        'Terms & Conditions',
                        'https://yourwebsite.com/terms',
                      )
                    }
                  >
                    {t(i18nKeys.TEXTS.TANDC)}
                  </Text>{' '}
                  {t(i18nKeys.TEXTS.AND)}{' '}
                  <Text
                    style={[
                      styles.linkText,
                      agreedError && { color: COLORS.RED },
                    ]}
                    onPress={() =>
                      openLink(
                        'Privacy Policy',
                        'https://yourwebsite.com/privacy',
                      )
                    }
                  >
                    {t(i18nKeys.TEXTS.PRIVACY_POLICY)}
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <View
            style={[styles.footerContainer, isCompact && styles.compactFooter]}
          >
            <Button
              title={
                isLoggingIn || isRefreshingToken
                  ? t(i18nKeys.BUTTONS.LOGGING_IN)
                  : t(i18nKeys.BUTTONS.CONTINUE)
              }
              loading={isLoggingIn || isRefreshingToken}
              onPress={handleContinue}
            />
            <TouchableOpacity
              style={[
                styles.guestButton,
                isCompact && styles.compactGuestButton,
              ]}
              activeOpacity={0.8}
              onPress={() => navigate('Placeholder')}
              disabled={isLoggingIn}
            >
              <Text style={styles.guestButtonText}>
                {t(i18nKeys.BUTTONS.GUEST_CONTINUE)}
              </Text>
            </TouchableOpacity>
            <Text style={styles.disclaimerText}>
              {t(i18nKeys.TEXTS.DISCLAIMER)}
            </Text>
          </View>
        </View>
        <Modal
          visible={modalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{webViewTitle}</Text>
              <TouchableOpacity
                onPress={handleCloseModal}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>
                  {t(i18nKeys.BUTTONS.DONE)}
                </Text>
              </TouchableOpacity>
            </View>
            <WebView source={{ uri: webViewUrl }} style={styles.webview} />
          </SafeAreaView>
          {modalVisible ? <ModalToastHost /> : null}
        </Modal>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default Login;

const styles = StyleSheet.create({
  safeView: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: METRICS.ms(24),
    paddingVertical: METRICS.ms(20),
  },
  compactContainer: {
    paddingVertical: METRICS.ms(10),
  },
  compactHeader: {
    marginTop: METRICS.ms(18),
    marginBottom: METRICS.ms(26),
  },
  compactLogo: {
    height: METRICS.s(52),
    marginBottom: METRICS.ms(14),
  },
  headerContainer: {
    alignItems: 'center',
    marginVertical: METRICS.ms(20),
  },
  logoWrapper: {
    width: '100%',
    height: METRICS.s(70),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(40),
  },
  logoImage: {
    width: '70%',
    height: '100%',
  },
  title: {
    fontSize: Typography.fontSizes.fs16,
    color: COLORS.TEXT_PRIMARY,
    marginBottom: METRICS.ms(6),
    lineHeight: METRICS.s(32),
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
    marginTop: METRICS.s(42),
    width: '100%',
    marginLeft: METRICS.ms(10),
  },
  compactForm: {
    marginTop: METRICS.s(18),
  },
  checkboxWrapper: {
    marginTop: -METRICS.s(11),
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: METRICS.s(3),
  },
  checkbox: {
    width: METRICS.s(22),
    height: METRICS.s(22),
    marginRight: METRICS.ms(7),
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    fontSize: Typography.fontSizes.fs14,
    lineHeight: METRICS.s(32),
    color: COLORS.TEXT_PRIMARY,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  inlineError: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs11,
    marginTop: METRICS.ms(2),
    marginLeft: METRICS.ms(28),
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontStyle: 'italic',
  },
  termsLabel: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_PRIMARY,
    flex: 1,
    flexWrap: 'wrap',
    fontFamily: Typography.fontFamily.Primary.Medium,
    lineHeight: METRICS.ms(18),
  },
  linkText: {
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_PRIMARY,
    fontSize: Typography.fontSizes.fs13,
  },
  footerContainer: {
    marginTop: METRICS.s(55),
    width: '100%',
    alignItems: 'center',
  },
  compactFooter: {
    marginTop: METRICS.s(42),
  },
  guestButton: {
    marginBottom: METRICS.s(30),
    marginTop: METRICS.s(50),
  },
  compactGuestButton: {
    marginBottom: METRICS.s(50),
    marginTop: METRICS.s(18),
  },
  guestButtonText: {
    color: COLORS.PRIMARY,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  disclaimerText: {
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.TEXT_MUTED,
    fontFamily: Typography.fontFamily.Primary.Regular,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    paddingVertical: METRICS.ms(12),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
  },
  modalTitle: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  closeButton: {
    padding: METRICS.ms(4),
  },
  closeButtonText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  webview: {
    flex: 1,
  },
});
