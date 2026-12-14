import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React, { createContext, useEffect, useState } from 'react';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { useDispatch, useSelector } from 'react-redux';
import { clearSession } from '../../Redux/Slices/AuthSlice';
import { userAutoLogout } from '../../Redux/Slices/CommonSlice';
import { GLOBAL, reduxStorage } from '../../Helpers';
import { replace } from '../../Helpers';
import { CONST } from '../../Config';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from '../Common/ModalToastHost';

const AutoLogoutContext = createContext({});

const AutoLogoutProvider = ({ children }) => {
  const dispatch = useDispatch();
  const Common = useSelector(state => state.common);

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (Common?.isLogout === true) {
      const timer = setTimeout(() => {
        if (GLOBAL.userToken) {
          setIsVisible(true);
        } else {
          dispatch(userAutoLogout(false));
        }
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [Common?.isLogout]);

  const handleLogout = async () => {
    GLOBAL.userToken = null;
    setIsVisible(false);
    dispatch(userAutoLogout(false));
    dispatch(clearSession());

    await reduxStorage.removeItem('user-token');

    setTimeout(() => replace(CONST.SCREENS.AUTHENTICATION), 350);
  };
  return (
    <AutoLogoutContext.Provider value={isVisible}>
      {children}

      <Modal
        visible={isVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.container}>
          <View style={styles.modal}>
            <View style={styles.contentView}>
              <Text style={styles.header}>
                {t(i18nKeys.MODALS.AUTO_LOGOUT)}
              </Text>
              <Text style={styles.desc}>
                {t(i18nKeys.MODALS.SESSION_EXPIRED)}
              </Text>
            </View>
            <View style={styles.buttonView}>
              <TouchableOpacity
                onPress={handleLogout}
                style={styles.buttonTouchView}
                activeOpacity={0.8}
              >
                <Text style={styles.buttonLabel}>
                  {t(i18nKeys.BUTTONS.LOGOUT)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        {isVisible ? <ModalToastHost /> : null}
      </Modal>
    </AutoLogoutContext.Provider>
  );
};

export { AutoLogoutContext };

export default AutoLogoutProvider;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  modal: {
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(12),
    width: METRICS.screenWidth - METRICS.ms(50),
    overflow: 'hidden',
    elevation: 5,
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  contentView: {
    paddingHorizontal: METRICS.ms(20),
    paddingVertical: METRICS.ms(20),
    alignItems: 'center',
  },
  header: {
    fontFamily: Typography.fontFamily.Primary.Bold,
    fontSize: Typography.fontSizes.fs16,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    marginBottom: METRICS.ms(8),
  },
  desc: {
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  buttonView: {
    borderTopWidth: 1,
    borderTopColor: COLORS.BORDER,
  },
  buttonTouchView: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.ms(14),
  },
  buttonLabel: {
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.RED,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
