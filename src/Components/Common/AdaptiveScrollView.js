import React, { forwardRef } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

const AdaptiveScrollView = forwardRef(
  (
    {
      children,
      onScroll,
      scrollEventThrottle,
      contentContainerStyle,
      keyboardShouldPersistTaps = 'handled',
      style,
      automaticallyAdjustKeyboardInsets = 'flase',
      ...props
    },
    ref,
  ) => (
    <ScrollView
      {...props}
      ref={ref}
      onScroll={onScroll}
      style={[styles.scrollView, style]}
      contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      bounces={false}
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
      automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
      scrollEventThrottle={scrollEventThrottle}
    >
      {children}
    </ScrollView>
  ),
);

AdaptiveScrollView.displayName = 'AdaptiveScrollView';

export default AdaptiveScrollView;

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
  },
});
