import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { COLORS } from '../Config/AppStyling';
import {
  useLazyCheckUpdateQuery,
  useLazyGetMasterDetailsQuery,
  useLazyRefreshTokenQuery,
} from '../Redux/APIs/authAPI';
import { setVersion } from '../Redux/Slices/AuthSlice';
import { isNewerVersion } from '../Helpers';
import { version as currentVersion } from '../../package.json';

const STORE_URL = Platform.select({
  ios: 'https://apps.apple.com/app/id',
  android: 'https://play.google.com/store/apps/details?id=',
});

const SPLASH_TIMEOUT_MS = 8000;

const Splash = ({ onFinish }) => {
  const dispatch = useDispatch();
  const [triggerRefreshToken] = useLazyRefreshTokenQuery();
  const [triggerCheckUpdate] = useLazyCheckUpdateQuery();
  const [triggerMasterDetails] = useLazyGetMasterDetailsQuery();

  const [updateDone, setUpdateDone] = useState(false);
  const [refreshDone, setRefreshDone] = useState(false);
  const isForceUpdate = useRef(false);
  const hasFinishedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const finishRefresh = () => {
      if (isMounted) setRefreshDone(true);
    };

    const finishUpdate = () => {
      if (isMounted) setUpdateDone(true);
    };

    const timeout = setTimeout(() => {
      if (isForceUpdate.current) return;
      finishUpdate();
      finishRefresh();
    }, SPLASH_TIMEOUT_MS);

    const runStartupChecks = async () => {
      const refreshPromise = triggerRefreshToken()
        .unwrap()
        .catch(() => null)
        .finally(finishRefresh);

      const updatePromise = triggerCheckUpdate()
        .unwrap()
        .then(response => {
          if (!isMounted) return;

          const appSettings =
            response?.app_settings ?? response?.data?.app_settings;
          const platformConfig = Platform.select({
            ios: appSettings?.ios,
            android: appSettings?.android,
          });

          if (platformConfig) {
            const { app_version: serverVersion, is_force_update } =
              platformConfig;
            dispatch(setVersion(currentVersion));

            if (
              is_force_update &&
              isNewerVersion(serverVersion, currentVersion)
            ) {
              isForceUpdate.current = true;
              Alert.alert(
                'Update Required',
                'A critical update is available. Please update the app to continue.',
                [
                  {
                    text: 'Update Now',
                    onPress: () => Linking.openURL(STORE_URL),
                  },
                ],
                { cancelable: false },
              );
              return;
            }
          }
          finishUpdate();
        })
        .catch(() => {
          finishUpdate();
        });

      const masterPromise = triggerMasterDetails()
        .unwrap()
        .catch(() => null);

      await Promise.allSettled([refreshPromise, updatePromise, masterPromise]);
    };

    runStartupChecks();

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [dispatch, triggerCheckUpdate, triggerMasterDetails, triggerRefreshToken]);

  useEffect(() => {
    if (
      updateDone &&
      refreshDone &&
      !isForceUpdate.current &&
      !hasFinishedRef.current
    ) {
      hasFinishedRef.current = true;
      onFinish?.();
    }
  }, [updateDone, refreshDone, onFinish]);

  return <View style={styles.main} />;
};

export default Splash;

const styles = StyleSheet.create({
  main: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
});
