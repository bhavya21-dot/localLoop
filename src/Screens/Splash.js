import { Animated, StyleSheet, View, Image, Platform } from 'react-native';
import { useEffect, useRef } from 'react';
import { CONST, IMAGES } from '../Config';
import { COLORS, METRICS } from '../Config/AppStyling';
import { useDispatch, useSelector } from 'react-redux';
import {
  checkUpdateRequest,
  refreshTokenRequest,
  setVersion,
} from '../Redux/Slices/AuthSlice';
import { GLOBAL, isNewerVersion } from '../Helpers';
import { version as currentVersion } from '../../package.json';

const Splash = ({ onFinish }) => {
  const dispatch = useDispatch();
  const { refreshRes, updateRes } = useSelector(state => state.auth);
  const isForceUpdate = useRef(false);

  useEffect(() => {
    dispatch(refreshTokenRequest());
    dispatch(checkUpdateRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!updateRes) return;

    const { status, response } = updateRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      const appSettings = response?.app_settings;

      const platformConfig = Platform.select({
        ios: appSettings?.ios,
        android: appSettings?.android,
      });

      if (platformConfig) {
        const { app_version: serverVersion, is_force_update } = platformConfig;
        dispatch(setVersion(currentVersion));

        const shouldUpdate =
          is_force_update && isNewerVersion(serverVersion, currentVersion);

        if (shouldUpdate) {
          isForceUpdate.current = true;

          const url =
            Platform.OS === 'ios'
              ? 'https://apps.apple.com/app/idYOUR_APP_ID'
              : 'https://play.google.com/store/apps/details?id=YOUR_PACKAGE_NAME';

          Alert.alert(
            'Update Required',
            'A critical update is available. Please update the app to continue.',
            [
              {
                text: 'Update Now',
                onPress: () => {
                  Linking.openURL(storeUrl);
                },
              },
            ],
            { cancelable: false },
          );
        }
      }
    }
  }, [updateRes, dispatch]);

  // useEffect(() => {
  //   const getRefreshToken = () => {
  //     if (!refreshRes) return;

  //     const { response, status } = refreshRes;
  //     console.log('Refresh from Global: ', GLOBAL.refreshToken);
  //   };
  //   getRefreshToken();
  // });
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (onFinish) {
        onFinish();
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [scaleAnim, fadeAnim, onFinish]);
  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoContainer,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Image source={IMAGES.SPLASH} resizeMode="cover" style={styles.logo} />
      </Animated.View>
    </View>
  );
};

export default Splash;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: METRICS.screenWidth,
    height: METRICS.screenHeight,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
});
