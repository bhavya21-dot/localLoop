import {
  Image,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TouchableWithoutFeedback,
  Alert,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { Button, Header, Input } from '../../Components/Common';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONST, ICONS, IMAGES } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { i18nKeys } from '../../i18n/locales/keys';
import { useTranslation } from 'react-i18next';
import {
  navigate,
  reduxStorage,
  replace,
  storage,
  ToastMessage,
  validatePhone,
} from '../../Helpers';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { loginRequest } from '../../Redux/Slices/AuthSlice';

const Login = () => {
  const { t } = useTranslation();

  const { loginRes } = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const isSubmitting = useRef(false);

  // Screen States
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [callingCode, setCallingCode] = useState('91');
  const [rememberMe, setRememberMe] = useState(false);
  const [agreed, setAgreed] = useState(true);

  // Error States
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [agreedError, setAgreedError] = useState(false);

  // WebView States
  const [modalVisible, setModalVisible] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState('');
  const [webViewTitle, setWebViewTitle] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedPhone = await reduxStorage.getItem('user-phone');
        const savedCountry = await reduxStorage.getItem('user-country');
        if (savedPhone) {
          setPhoneNumber(savedPhone);
          setRememberMe(true);
        }
        if (savedCountry) {
          setCountryCode(savedCountry);
        }
      } catch (error) {
        console.log('Error loading remembered data:', error);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const handleLogin = async () => {
      if (!loginRes || !isSubmitting.current) return;

      const { response, status } = loginRes;
      //console.log('User Data: ', userData);

      if (status === CONST.RESPONSES.NULL) {
        setLoading(true);
      }

      if (status === CONST.RESPONSES.SUCCESS) {
        isSubmitting.current = false;
        if (rememberMe) {
          await reduxStorage.setItem('user-phone', phoneNumber);
          await reduxStorage.setItem('user-country', countryCode);
        }
        setLoading(false);

        navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
          phoneNumber: phoneNumber,
          countryCode: `+${callingCode}`,
          rememberMe: rememberMe,
        });
      }
      if (status === CONST.RESPONSES.FAILED) {
        isSubmitting.current = false;
        setLoading(false);
        Alert.alert('Something went wrong', response?.message);
        return;
      }
    };
    handleLogin();
  }, [loginRes, rememberMe, dispatch, navigate]);

  useFocusEffect(
    useCallback(() => {
      setLoading(false);
      setHasError(false);
      setAgreedError(false);
      setErrorMsg('');
      isSubmitting.current = false;
    }, []),
  );

  const openLink = (title, url) => {
    setWebViewTitle(title);
    setWebViewUrl(url);
    setModalVisible(true);
  };

  const [loading, setLoading] = useState(false);

  const handleContinue = () => {
    Keyboard.dismiss();
    const validation = validatePhone(countryCode, phoneNumber);

    if (!phoneNumber) {
      setHasError(true);
      setErrorMsg(t(i18nKeys.ERROR.NO_PHONE));
      return;
    }

    if (!validation.isValid) {
      setHasError(true);
      setErrorMsg(
        t(i18nKeys.ERROR.INVALID_PHONE, { countryCode: countryCode }),
      );
      return;
    }
    if (!agreed) {
      setAgreedError(true);
      return;
    }

    setErrorMsg('');
    setHasError(false);
    setAgreedError(false);
    setLoading(true);
    isSubmitting.current = true;

    const formData = new FormData();
    formData.append('country_code', `+${callingCode}`);
    formData.append('phone_number', phoneNumber);
    formData.append('step', '1');

    dispatch(loginRequest(formData));
  };

  const handleSelectCountry = country => {
    setCountryCode(country.code);
    setCallingCode(country.dial_code.replace('+', ''));
    setHasError(false);
    setErrorMsg('');
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeView}>
        <View style={styles.container}>
          <Header
            isLogo={true}
            title={t(i18nKeys.TEXTS.JOIN)}
            subtitle={t(i18nKeys.TEXTS.SUBTITLE)}
            logo={IMAGES.LOGIN_LOGO}
          />

          <View style={styles.formContainer}>
            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              placeholder={t(i18nKeys.PLACEHOLDERS.PHONE_NUMBER)}
              iconSource={ICONS.PHONE}
              isPhone={true}
              value={phoneNumber}
              onChangeText={text => {
                setPhoneNumber(text);
                if (hasError) {
                  setHasError(false);
                  setErrorMsg('');
                }
              }}
              countryCode={countryCode}
              callingCode={callingCode}
              onSelectCountry={handleSelectCountry}
              error={hasError}
              erroMessage={errorMsg}
            />

            <View style={styles.checkboxWrapper}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setRememberMe(!rememberMe)}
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
                onPress={() => {
                  const newAgreed = !agreed;
                  setAgreed(newAgreed);
                  if (newAgreed && agreedError) {
                    setAgreedError(false);
                  }
                }}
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
                    style={styles.linkText}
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
                    style={styles.linkText}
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

          <View style={styles.footerContainer}>
            <Button
              title={
                loading
                  ? t(i18nKeys.BUTTONS.LOGGING_IN)
                  : t(i18nKeys.BUTTONS.CONTINUE)
              }
              loading={loading}
              onPress={handleContinue}
            />
            <TouchableOpacity
              style={styles.guestButton}
              activeOpacity={0.8}
              onPress={() =>
                navigate(CONST.SCREENS.MAIN, {
                  screen: CONST.SCREENS.DASHBOARD.HOME,
                  params: { isGuest: true },
                })
              }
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
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>
                  {t(i18nKeys.BUTTONS.DONE)}
                </Text>
              </TouchableOpacity>
            </View>
            <WebView source={{ uri: webViewUrl }} style={styles.webview} />
          </SafeAreaView>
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
    fontSize: Typography.fontSizes.fs17,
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
    marginTop: METRICS.s(50),
    width: '100%',
  },
  checkboxWrapper: {
    marginTop: METRICS.s(10),
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: METRICS.s(10),
  },
  checkbox: {
    width: METRICS.s(18),
    height: METRICS.s(18),
    marginRight: METRICS.ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    fontSize: Typography.fontSizes.fs13,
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
  },
  footerContainer: {
    marginTop: METRICS.s(60),
    width: '100%',
    alignItems: 'center',
  },
  guestButton: {
    marginBottom: METRICS.s(30),
    marginTop: METRICS.s(45),
  },
  guestButtonText: {
    color: COLORS.PRIMARY,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  disclaimerText: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_LIGHT,
    textAlign: 'center',
    fontFamily: Typography.fontFamily.Primary.Medium,
    marginBottom: METRICS.ms(6),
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
