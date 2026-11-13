import { Animated, StyleSheet, View, Image } from 'react-native';
import { useEffect, useRef } from 'react';
import { IMAGES } from '../Config';
import { COLORS, METRICS } from '../Config/AppStyling';
import { useDispatch, useSelector } from 'react-redux';
import { refreshTokenRequest } from '../Redux/Slices/AuthSlice';
import { GLOBAL } from '../Helpers';

const Splash = ({ onFinish }) => {
  const dispatch = useDispatch();
  const { refreshRes } = useSelector(state => state.auth);

  useEffect(() => {
    dispatch(refreshTokenRequest());
  }, [dispatch]);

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

    // Timer to automatically transition away from the splash screen after 2.5 seconds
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
