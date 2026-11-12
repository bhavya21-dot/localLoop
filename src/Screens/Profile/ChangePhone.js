import {
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS } from '../../Config/AppStyling';
import { goBack, navigate, validatePhone } from '../../Helpers';
import { CONST, ICONS } from '../../Config';
import { Button, Header, Input } from '../../Components/Common';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';

const ChangePhone = () => {
  const { t } = useTranslation();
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
    navigate(CONST.SCREENS.AUTH.VERIFY_OTP);
  };
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.safeContainer}>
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
  formContainer: {
    marginTop: METRICS.s(50),
    width: '100%',
  },
  footerContainer: {
    marginTop: METRICS.s(60),
    width: '100%',
    alignItems: 'center',
  },
});
