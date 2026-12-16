import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { COLORS, METRICS } from '../../Config/AppStyling';

const step = (value, toValue, duration) =>
  Animated.timing(value, { toValue, duration, useNativeDriver: true });

const HighlightBlink = ({ active, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      opacity.setValue(0);
      return undefined;
    }
    const animation = Animated.sequence([
      step(opacity, 1, 250),
      step(opacity, 0.15, 250),
      step(opacity, 1, 250),
      step(opacity, 0.15, 250),
      step(opacity, 1, 250),
      step(opacity, 0, 600),
    ]);
    animation.start();
    return () => animation.stop();
  }, [active, opacity]);

  if (!active) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, style, { opacity }]}
    />
  );
};

export default HighlightBlink;

const styles = StyleSheet.create({
  overlay: {
    width: METRICS.screenWidth,
    position: 'absolute',
    top: 0,
    left: -16,
    right: -16,
    bottom: 0,
    backgroundColor: COLORS.LIGHT_BLUE_50,
  },
});
