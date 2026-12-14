import { Image, StyleSheet, Text, View } from 'react-native';
import React, { useState } from 'react';
import { Dropdown } from 'react-native-element-dropdown';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';

const DropdownInput = ({
  label,
  labelStyles,
  placeholder = 'Select a option',
  iconSource,
  data = [],
  value,
  onChange,
  error = false,
  errorMessage = '',
  disabeld = false,
  containerStyles,
  wrapperStyles,
}) => {
  const [focus, setFocus] = useState(false);

  const renderItem = item => {
    const isSelected = item.value === value;
    return (
      <View style={styles.itemContainer}>
        <Text style={[styles.itemText, isSelected && styles.selectedItemText]}>
          {item.label}
        </Text>
        {isSelected && <Text style={styles.checkmarkText}>✓</Text>}
      </View>
    );
  };
  return (
    <View style={[styles.container, wrapperStyles]}>
      {label && <Text style={[styles.label, labelStyles]}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          containerStyles,
          focus && styles.focusContainer,
          error && styles.errorContainer,
        ]}
      >
        <Dropdown
          style={styles.dropdown}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          inputSearchStyle={styles.inputSearchStyle}
          iconStyle={styles.iconStyle}
          data={data}
          disable={disabeld}
          maxHeight={200}
          labelField="label"
          valueField="value"
          placeholder={placeholder}
          value={value}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={item => {
            setFocus(false);
            onChange(item);
          }}
          renderItem={renderItem}
          containerStyle={styles.dropdownMenuContainer}
          activeColor={COLORS.BACKGROUND}
          renderRightIcon={() =>
            iconSource ? (
              <Image
                source={iconSource}
                resizeMode="contain"
                style={styles.rightIcon}
              />
            ) : null
          }
        />
      </View>

      {error && errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );
};

export default React.memo(DropdownInput);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: METRICS.ms(16),
  },
  label: {
    fontSize: Typography.fontSizes.fs12,
    color: COLORS.TEXT_MUTED,
    marginBottom: METRICS.ms(6),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  inputContainer: {
    height: METRICS.s(30),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  focusContainer: {
    borderBottomColor: COLORS.PRIMARY,
  },
  errorContainer: {
    borderBottomColor: COLORS.RED,
  },
  dropdown: {
    flex: 1,
  },
  placeholderStyle: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.TEXT_LIGHT,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
  selectedTextStyle: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.TEXT_DARK,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  rightIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    tintColor: COLORS.PRIMARY,
  },
  dropdownMenuContainer: {
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    paddingVertical: METRICS.ms(8),
    marginTop: METRICS.ms(6),
    borderWidth: 0,
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(20),
    position: 'relative',
  },
  itemText: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.TEXT_DARK,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textAlign: 'center',
  },
  selectedItemText: {
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  checkmarkText: {
    position: 'absolute',
    right: METRICS.ms(20),
    fontSize: Typography.fontSizes.fs16,
    color: COLORS.PRIMARY,
    fontWeight: 'bold',
  },
  errorText: {
    color: COLORS.RED,
    fontSize: Typography.fontSizes.fs11,
    marginTop: METRICS.ms(4),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
});
