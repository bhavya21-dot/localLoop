import {
  Image,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { goBack } from '../../../Helpers';
import { ICONS } from '../../../Config';
import { METRICS } from '../../../Config/AppStyling';

const DEFAULT_COORDS = { latitude: 38.8316, longitude: -77.1197 };

const Map = ({ route }) => {
  const insets = useSafeAreaInsets();
  const coords = route?.params?.coords ?? DEFAULT_COORDS;
  const [tracks, setTracks] = useState(true);
  return (
    <View style={styles.container}>
      <MapView
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...coords,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        userInterfaceStyle="light"
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      >
        <Marker
          coordinate={coords}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={tracks}
        >
          <Image
            source={ICONS.MAP_PIN}
            style={styles.pin}
            resizeMode="contain"
            onLoadEnd={() => setTimeout(() => setTracks(false), 300)}
          />
        </Marker>
      </MapView>

      <TouchableOpacity
        style={[styles.back, { top: insets.top + METRICS.ms(8) }]}
        onPress={goBack}
        hitSlop={styles.hitSlop}
      >
        <Image
          source={ICONS.BACK_BLACK}
          style={styles.backIcon}
          resizeMode="contain"
        />
      </TouchableOpacity>
    </View>
  );
};

export default Map;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pin: {
    width: METRICS.s(46),
    height: METRICS.s(46),
  },
  back: {
    position: 'absolute',
    left: METRICS.ms(16),
  },
  backIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
