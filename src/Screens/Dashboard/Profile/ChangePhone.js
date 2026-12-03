import {
  Image,
  Keyboard,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS, Typography } from '../../../Config/AppStyling';
import {
  goBack,
  navigate,
  ToastMessage,
  validatePhone,
} from '../../../Helpers';
import { CONST, ICONS } from '../../../Config';
import {
  AdaptiveScrollView,
  Button,
  Header,
  Input,
} from '../../../Components/Common';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { useDispatch, useSelector } from 'react-redux';
import {
  changeNumberReq,
  clearChangeNum,
} from '../../../Redux/Slices/ProfileSlice';

const ChangePhone = ({ route }) => {
  const { phone } = route.params;
  const dispatch = useDispatch();
  const { changeNumRes } = useSelector(state => state.profile);

  // Screen States
  const [loading, setLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [callingCode, setCallingCode] = useState('91');

  useFocusEffect(
    useCallback(() => {
      setLoading(false);
      setHasError(false);
      setErrorMsg('');
    }, []),
  );

  useEffect(() => {
    if (phone) {
      setPhoneNumber(phone);
    }
  }, [route.params]);

  /* ----------------------------------------------------------------
RESPONSE HANDLING & NAVIGATION
------------------------------------------------------------------- */

  useEffect(() => {
    const changePhone = () => {
      if (!changeNumRes) return;

      const { status, response } = changeNumRes;
      //console.log('OTP: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        setLoading(false);
        dispatch(clearChangeNum());
        navigate(CONST.SCREENS.AUTH.VERIFY_OTP, {
          phoneNumber: phoneNumber,
          countryCode: `+${callingCode}`,
          changeNumber: true,
        });
      } else if (status === CONST.RESPONSES.FAILED) {
        setLoading(false);
        dispatch(clearChangeNum());
        if (response?.message.includes('400'))
          ToastMessage.error(t(i18nKeys.ERROR.NUMBER_EXISTS), 3000);
        return;
      }
    };
    changePhone();
  });

  /* ----------------------------------------------------------------
COUNTRY SELECTION & VALIDATIONS
------------------------------------------------------------------- */

  const handleSelectCountry = country => {
    setCountryCode(country.code);
    setCallingCode(country.dial_code.replace('+', ''));
    setHasError(false);
    setErrorMsg('');
  };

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
    setErrorMsg('');
    setHasError(false);
    setLoading(true);

    const params = {
      type: 'phone',
      country_code: `+${callingCode}`,
      phone_number: phoneNumber.trim(),
    };
    dispatch(changeNumberReq(params));
  };
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeContainer}>
        <AdaptiveScrollView keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backButton}
              activeOpacity={0.8}
              onPress={goBack}
            >
              <Image
                source={ICONS.BACK_BLACK}
                resizeMode="contain"
                style={styles.backIcon}
              />
            </TouchableOpacity>
          </View>
          <Header
            title={t(i18nKeys.TEXTS.CHANGE_NUMBER)}
            subtitle={t(i18nKeys.TEXTS.CHANGE_NUMBER_SUB)}
            containerStyles={{ marginTop: METRICS.ms(14) }}
          />
          <View style={styles.formContainer}>
            <Input
              label={t(i18nKeys.LABELS.PHONE_NUMBER)}
              labelStyles={styles.labelStyles}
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
              errorTextStyles={styles.errorStyle}
            />
          </View>
          <View style={styles.footerContainer}>
            <Button
              title={
                loading
                  ? t(i18nKeys.BUTTONS.VERIFYING)
                  : t(i18nKeys.BUTTONS.CONTINUE)
              }
              loading={loading}
              onPress={handleContinue}
            />
          </View>
        </AdaptiveScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default ChangePhone;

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
    width: METRICS.s(22),
    height: METRICS.s(22),
    justifyContent: 'center',
    //marginLeft: METRICS.ms(-5),
  },
  backIcon: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    marginTop: METRICS.s(50),
    width: '100%',
  },
  footerContainer: {
    marginTop: METRICS.s(70),
    width: '100%',
    alignItems: 'center',
  },
  labelStyles: {
    fontSize: Typography.fontSizes.fs13,
    marginLeft: METRICS.ms(8),
  },
  errorStyle: {
    marginLeft: METRICS.ms(70),
  },
});
