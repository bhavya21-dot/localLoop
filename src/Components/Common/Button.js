import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ImageBackground,
} from 'react-native';
import React from 'react';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { IMAGES } from '../../Config';

const Button = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        (disabled || loading) && styles.disabledButton,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      <ImageBackground
        source={IMAGES.BUTTON_BG}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, styles.bgImage]}
      >
        {loading ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color={COLORS.WHITE} />
            <Text style={styles.buttonText}>{title}</Text>
          </View>
        ) : (
          <Text style={[styles.buttonText, textStyle]}>{title}</Text>
        )}
      </ImageBackground>
    </TouchableOpacity>
  );
};

export default Button;

const styles = StyleSheet.create({
  button: {
    width: '80%',
    borderRadius: METRICS.s(16),
    paddingVertical: METRICS.ms(2),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: COLORS.PRIMARY,
    minHeight: METRICS.s(45),
    shadowColor: COLORS.PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  disabledButton: {
    opacity: 0.6,
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonRow: {
    flexDirection: 'row',
  },
  bgImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    marginLeft: METRICS.ms(10),
  },
});
