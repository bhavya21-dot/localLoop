// ScreenOverlay.js
import React, { useState } from 'react';
import { View, Image, StyleSheet, TouchableOpacity, Text } from 'react-native';

const ScreenOverlay = ({ mockupSource, children }) => {
  const [showOverlay, setShowOverlay] = useState(true);
  const [isTransparent, setIsTransparent] = useState(true);

  return (
    <View style={styles.container}>
      {/* Your actual coded app screen */}
      <View style={styles.appScreen}>{children}</View>

      {/* Figma Mockup Overlay Layer */}
      {showOverlay && (
        <View
          pointerEvents="none"
          style={[
            styles.overlayContainer,
            StyleSheet.absoluteFill,
            { opacity: isTransparent ? 0.45 : 1 },
          ]}
        >
          <Image
            source={mockupSource}
            style={styles.overlayImage}
            resizeMode="cover" // CHANGED: 'cover' stretches the mockup 1:1 to match screen dimensions
          />
        </View>
      )}

      {/* Quick floating controls to toggle view */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => setShowOverlay(!showOverlay)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>
            {showOverlay ? 'Hide Figma' : 'Show Figma'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => setIsTransparent(!isTransparent)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>
            {isTransparent ? 'Solid' : 'Faded'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ScreenOverlay;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  appScreen: {
    flex: 1,
  },
  overlayContainer: {
    zIndex: 99999,
  },
  overlayImage: {
    width: '100%',
    height: '100%',
  },
  controls: {
    position: 'absolute',
    top: 60,
    right: 20,
    flexDirection: 'row',
    gap: 8,
    zIndex: 100000,
  },
  button: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
