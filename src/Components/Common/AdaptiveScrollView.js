import React, { forwardRef } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

const AdaptiveScrollView = forwardRef(
  (
    {
      children,
      contentContainerStyle,
      keyboardShouldPersistTaps = 'handled',
      style,
      ...props
    },
    ref,
  ) => (
    <ScrollView
      {...props}
      ref={ref}
      style={[styles.scrollView, style]}
      contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      bounces={false}
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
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
