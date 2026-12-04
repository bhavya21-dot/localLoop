import { Alert, Linking, Platform, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CONST } from '../Config';
import { COLORS } from '../Config/AppStyling';
import {
  checkUpdateRequest,
  masterDetailsReq,
  refreshTokenRequest,
  setVersion,
} from '../Redux/Slices/AuthSlice';
import { isNewerVersion } from '../Helpers';
import { version as currentVersion } from '../../package.json';

const STORE_URL = Platform.select({
  ios: 'https://apps.apple.com/app/idYOUR_APP_ID',
  android: 'https://play.google.com/store/apps/details?id=YOUR_PACKAGE_NAME',
});

const Splash = ({ onFinish }) => {
  const dispatch = useDispatch();
  const { refreshRes, updateRes } = useSelector(state => state.auth);
  const [updateDone, setUpdateDone] = useState(false);
  const [refreshDone, setRefreshDone] = useState(false);
  const isForceUpdate = useRef(false);

  useEffect(() => {
    dispatch(refreshTokenRequest());
    dispatch(checkUpdateRequest());
    dispatch(masterDetailsReq());

    const timeout = setTimeout(() => {
      setUpdateDone(true);
      setRefreshDone(true);
    }, 8000);
    return () => clearTimeout(timeout);
  }, [dispatch]);

  useEffect(() => {
    if (!updateRes) return;

    if (updateRes.status === CONST.RESPONSES.SUCCESS) {
      const appSettings = updateRes.response?.app_settings;
      const platformConfig = Platform.select({
        ios: appSettings?.ios,
        android: appSettings?.android,
      });

      if (platformConfig) {
        const { app_version: serverVersion, is_force_update } = platformConfig;
        dispatch(setVersion(currentVersion));

        if (is_force_update && isNewerVersion(serverVersion, currentVersion)) {
          isForceUpdate.current = true;
          Alert.alert(
            'Update Required',
            'A critical update is available. Please update the app to continue.',
            [{ text: 'Update Now', onPress: () => Linking.openURL(STORE_URL) }],
            { cancelable: false },
          );
          return;
        }
      }
    }
    setUpdateDone(true);
  }, [updateRes, dispatch]);

  useEffect(() => {
    if (!refreshRes) return;

    setRefreshDone(true);
  }, [refreshRes]);

  useEffect(() => {
    if (updateDone && refreshDone && !isForceUpdate.current) {
      onFinish?.();
    }
  }, [updateDone, refreshDone, onFinish]);

  return <View style={{ flex: 1, backgroundColor: COLORS.BACKGROUND }} />;
};

export default Splash;
