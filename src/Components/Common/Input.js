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
import { ICONS } from '../../Config';

const Input = ({
  ref,
  onFocus,
  onSubmitEditing,
  label,
  labelStyles,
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
  errorTextStyles,
  rowStyles,
  containerStyles,
  inputUnderlineStyles,
  inputStyles,
  autocapitalize = 'none',
  autoCorrect = false,
  capitalize = false,
  editable = true,
  returnKeyType = 'default',
  wrapperStyles,
  pickerStyles,
  multiline,
  numberOfLines = 1,
  submitBehaviour,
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
    <View style={[styles.container, containerStyles]}>
      {label && <Text style={[styles.label, labelStyles]}>{label}</Text>}

      <View style={[styles.inputRow, rowStyles]}>
        {isPhone && (
          <View style={[styles.countryPickerContainer, pickerStyles]}>
            <TouchableOpacity
              style={styles.countryPickerButton}
              onPress={() => setShowPicker(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.callingCode}>+{callingCode}</Text>
              <Image
                source={ICONS.DROPDOWN}
                style={styles.dropdownArrow}
                resizeMode="cover"
              />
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

        <View
          style={[
            styles.textInputWrapper,
            multiline && styles.multilineWrapper,
            wrapperStyles,
          ]}
        >
          <View
            style={[
              styles.inputUnderlineBox,
              multiline && styles.multilineBox,
              inputUnderlineStyles,
              error && styles.errorInput,
            ]}
          >
            <TextInput
              ref={ref ? ref : null}
              onFocus={onFocus}
              onSubmitEditing={onSubmitEditing}
              style={[
                styles.input,
                multiline && styles.multilineInput,
                inputStyles,
              ]}
              value={value}
              onChangeText={handleTextChange}
              placeholder={placeholder}
              placeholderTextColor={COLORS.TEXT_LIGHT}
              secureTextEntry={secureTextEntry}
              keyboardType={isPhone ? 'phone-pad' : keyboardType}
              autoCapitalize={capitalize ? 'words' : autocapitalize}
              autoCorrect={autoCorrect}
              editable={editable}
              returnKeyType={returnKeyType}
              multiline={multiline}
              numberOfLines={numberOfLines}
              submitBehavior={submitBehaviour}
            />

            {iconSource && (
              <Image
                source={iconSource}
                style={[styles.defaultIconStyle, iconStyle]}
                resizeMode="cover"
              />
            )}
          </View>
        </View>
      </View>

      {error && erroMessage ? (
        <Text style={[styles.errorText, errorTextStyles]}>{erroMessage}</Text>
      ) : null}
    </View>
  );
};

export default React.memo(Input);

const styles = StyleSheet.create({
  container: {
    marginBottom: METRICS.ms(24),
    width: '100%',
  },
  label: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_MUTED,
    marginBottom: METRICS.ms(26),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorInput: {
    borderBottomColor: COLORS.RED,
  },
  countryPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    paddingBottom: METRICS.ms(8),
    marginRight: METRICS.ms(12),
    height: METRICS.ms(42),
  },
  textInputWrapper: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    height: METRICS.ms(42),
  },
  inputUnderlineBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    marginLeft: METRICS.ms(10),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    paddingBottom: METRICS.ms(8),
  },
  input: {
    flex: 1,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    paddingVertical: 0,
    paddingLeft: 0,
    marginLeft: 0,
    borderBottomWidth: 0,
    height: '100%',
  },
  defaultIconStyle: {
    width: METRICS.s(18),
    height: METRICS.s(18),
  },
  countryPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  callingCode: {
    fontSize: Typography.fontSizes.fs15,
    color: COLORS.TEXT_DARK,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  dropdownArrow: {
    marginLeft: METRICS.ms(20),
  },
  errorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs12,
    marginTop: METRICS.ms(5),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  multilineWrapper: {
    height: 'auto',
    minHeight: METRICS.s(34),
  },
  multilineBox: {
    height: 'auto',
    minHeight: METRICS.s(34),
  },
  multilineInput: {
    height: 'auto',
    maxHeight: METRICS.s(120),
    paddingTop: 0,
    paddingBottom: 0,
    textAlignVertical: 'center',
  },
});
