import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { CountryPicker } from 'react-native-country-codes-picker';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';

const Input = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType = 'default',
  iconSource,
  iconStyle,
  isPhone = false,
  callingCode = '91',
  onSelectCountry,
  error = false,
  erroMessage = '',
  rowStyles,
  autocapitalize = 'none',
  autoCorrect = false,
  capitalize = false,
  editable = true,
}) => {
  const [showPicker, setShowPicker] = useState(false);

  const handleBackdrop = item => {
    if (onSelectCountry) {
      onSelectCountry(item);
    }
    setShowPicker(false);
  };

  const formatTitleCase = text => {
    return text.replace(/\b\w/g, char => char.toUpperCase());
  };

  const handleTextChange = text => {
    let formattedText = text;
    if (isPhone) {
      formattedText = text.replace(/[^0-9]/g, '');
    } else if (capitalize) {
      formattedText = formatTitleCase(text);
    }

    if (onChangeText) {
      onChangeText(formattedText);
    }
  };
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View style={[styles.inputRow, rowStyles, error && styles.errorInput]}>
        {isPhone && (
          <View style={styles.countryPickerContainer}>
            <TouchableOpacity
              style={styles.countryPickerButton}
              onPress={() => setShowPicker(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.callingCode}>+{callingCode}</Text>
              <Text style={styles.dropdownArrow}> ▼</Text>
            </TouchableOpacity>

            <CountryPicker
              show={showPicker}
              pickerButtonOnPress={handleBackdrop}
              onBackdropPress={() => setShowPicker(false)}
              style={{
                modal: {
                  height: '70%',
                  backgroundColor: COLORS.WHITE,
                },
              }}
            />
          </View>
        )}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor={COLORS.TEXT_LIGHT}
          secureTextEntry={secureTextEntry}
          keyboardType={isPhone ? 'phone-pad' : keyboardType}
          autoCapitalize={capitalize ? 'words' : autocapitalize}
          autoCorrect={autoCorrect}
          editable={editable}
        />

        {iconSource && (
          <Image
            source={iconSource}
            style={[styles.defaultIconStyle, iconStyle]}
            resizeMode="cover"
          />
        )}
      </View>

      {error && erroMessage ? (
        <Text style={styles.errorText}>{erroMessage}</Text>
      ) : null}
    </View>
  );
};

export default Input;

const styles = StyleSheet.create({
  container: {
    marginBottom: METRICS.ms(24),
    width: '100%',
  },
  label: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_MUTED,
    marginBottom: METRICS.ms(6),
    fontFamily: Typography.fontFamily.Primary.Medium,
    marginBottom: METRICS.ms(18),
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: METRICS.ms(4),
  },
  errorInput: {
    borderBottomColor: COLORS.RED,
  },
  input: {
    flex: 1,
    fontSize: Typography.fontSizes.fs15,
    color: COLORS.TEXT_DARK,
    paddingVertical: METRICS.ms(8),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BOTTOM_BORDER,
  },
  icon: {
    marginLeft: METRICS.ms(8),
  },
  defaultIconStyle: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    marginLeft: METRICS.s(8),
  },
  countryPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: METRICS.ms(12),
    paddingRight: METRICS.ms(8),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BOTTOM_BORDER,
    paddingBottom: METRICS.ms(8),
  },
  countryPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.ms(4),
  },
  callingCode: {
    fontSize: Typography.fontSizes.fs15,
    color: COLORS.TEXT_DARK,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  dropdownArrow: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.BLACK,
    marginLeft: METRICS.ms(4),
  },
  errorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    marginTop: METRICS.ms(5),
  },
});
