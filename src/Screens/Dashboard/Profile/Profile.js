import {
  Image,
  ImageBackground,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  GLOBAL,
  isAxiosNetworkError,
  navigate,
  reduxStorage,
  replace,
  ToastMessage,
  APP,
  handleFailResponse,
} from '../../../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { DestructiveModal } from '../../../Components/Modals';
import { Loader } from '../../../Components/Common';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearProfileState,
  getProfileRequest,
  updateNotificationReq,
  clearUpdateNotifyRes,
} from '../../../Redux/Slices/ProfileSlice';
import {
  logoutRequest,
  deleteAccRequest,
  clearDeleteAccRes,
  clearLogoutRes,
} from '../../../Redux/Slices/AuthSlice';

const ProfileCard = React.memo(function ProfileCard({
  item,
  isCompact,
  switchValue,
  onToggle,
}) {
  return (
    <TouchableOpacity
      style={[styles.cardItem, isCompact && styles.compactCardItem]}
      activeOpacity={item.isSwitch ? 1 : 0.8}
      onPress={item.onPress}
    >
      <View style={styles.cardIconBox}>
        <Image
          source={item.icon}
          resizeMode="contain"
          style={[styles.cardIcon, isCompact && styles.compactCardIcon]}
        />
      </View>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.isSwitch && (
        <TouchableOpacity
          style={[styles.switchStyle, isCompact && styles.compactSwitchStyle]}
          onPress={event => {
            event.stopPropagation();
            onToggle?.();
          }}
        >
          <Image
            source={switchValue ? ICONS.TOGGLE_ON : ICONS.TOGGLE_OFF}
            resizeMode="cover"
            style={styles.toggleButton}
          />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
});

const Profile = () => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const getProfileRes = useSelector(state => state.profile.getProfileRes);
  const updateNotifyRes = useSelector(state => state.profile.updateNotifyRes);
  const logoutRes = useSelector(state => state.auth.logoutRes);
  const deleteRes = useSelector(state => state.auth.deleteRes);
  const masterDetails = useSelector(state => state.auth.masterDetails);

  const masterData = masterDetails?.response;

  // Screen States
  const profileData = useMemo(
    () =>
      getProfileRes?.status === CONST.RESPONSES.SUCCESS
        ? getProfileRes.response?.data ?? getProfileRes.response
        : null,
    [getProfileRes],
  );
  const IMAGE_URL = masterData?.mediaBaseUrl?.baseUrl;
  const imageName = profileData?.profile_image;
  const imageSource = useMemo(
    () =>
      imageName && imageName !== 'null'
        ? { uri: `${IMAGE_URL}profile-image/${imageName}` }
        : ICONS.PROFILE_PLACEHOLDER,
    [IMAGE_URL, imageName],
  );

  const [notificationOn, setNotificationOn] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('delete');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const isActionInProgress = isLoggingOut || isDeletingAccount;
  const isCompact = height - insets.top - insets.bottom - METRICS.s(60) < 620;

  /* ----------------------------------------------------------------
PROFILE FETCHING
------------------------------------------------------------------- */

  useFocusEffect(
    useCallback(() => {
      if (!profileData) {
        dispatch(getProfileRequest());
      }
    }, [dispatch, profileData]),
  );

  useEffect(() => {
    const getProfile = () => {
      if (!getProfileRes) return;

      const { status, response } = getProfileRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        const data = response?.data ?? response;
        setNotificationOn(
          data?.is_notifications_on === true ||
            Number(data?.is_notifications_on) === 1,
        );
      } else if (status === CONST.RESPONSES.FAILED) {
        const networkFailed = isAxiosNetworkError(
          getProfileRes?.error ?? getProfileRes,
        );
        dispatch(clearProfileState());
        if (Number(response?.status) === 401) {
          return;
        } else if (!networkFailed) {
          ToastMessage.error(response?.message, 3000);
        } else {
          ToastMessage.error(t(i18nKeys.ERROR.NO_SERVICE), 5000);
        }
        return;
      }
    };
    getProfile();
  }, [dispatch, getProfileRes]);

  /* ----------------------------------------------------------------
NOTIFICATION TOGGLE & RESPONSE HANDLING
------------------------------------------------------------------- */

  const updatingRef = useRef(false);
  const previousNotificationRef = useRef(notificationOn);

  const handleToggling = useCallback(() => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    const nextValue = !notificationOn;
    previousNotificationRef.current = notificationOn;
    setNotificationOn(nextValue);
    dispatch(
      updateNotificationReq({
        desired_is_notifications_on: nextValue ? 1 : 0,
      }),
    );
  }, [dispatch, notificationOn]);

  useEffect(() => {
    if (!updateNotifyRes || updateNotifyRes.status === CONST.RESPONSES.NULL) {
      return;
    }

    const { status, response } = updateNotifyRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      updatingRef.current = false;

      const msg =
        typeof response?.message === 'string'
          ? response.message.toLowerCase()
          : '';
      const confirmedValue =
        response?.desired_is_notifications_on ??
        (msg.includes('disabled')
          ? 0
          : msg.includes('enabled')
          ? 1
          : notificationOn
          ? 1
          : 0);
      setNotificationOn(Number(confirmedValue) === 1);
      dispatch(clearUpdateNotifyRes());
    } else if (status === CONST.RESPONSES.FAILED) {
      updatingRef.current = false;
      setNotificationOn(previousNotificationRef.current);
      ToastMessage.error(
        response?.message || t(i18nKeys.ERROR.NO_NOTIFICATION),
        3000,
      );
      dispatch(clearUpdateNotifyRes());
    }
  }, [dispatch, notificationOn, updateNotifyRes]);

  /* ----------------------------------------------------------------
LOGOUT & DELETE ACCOUNT
------------------------------------------------------------------- */

  useEffect(() => {
    const handleLogoutSuccess = async () => {
      if (!logoutRes || logoutRes.status === CONST.RESPONSES.NULL) return;

      const { status } = logoutRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        GLOBAL.userToken = null;
        await reduxStorage.removeItem('user-token');
        dispatch(clearLogoutRes());
        replace(CONST.SCREENS.AUTHENTICATION);
      } else if (status === CONST.RESPONSES.FAILED) {
        setIsLoggingOut(false);
        handleFailResponse(logoutRes?.response, 3000);
        dispatch(clearLogoutRes());
      }
    };
    handleLogoutSuccess();
  }, [logoutRes, dispatch]);

  useEffect(() => {
    const deleteAccountSuccess = async () => {
      if (!deleteRes || deleteRes?.status === CONST.RESPONSES.NULL) return;

      const { status } = deleteRes;

      if (status === CONST.RESPONSES.SUCCESS) {
        GLOBAL.userToken = null;
        await reduxStorage.removeItem('user-token');
        dispatch(clearDeleteAccRes());
        replace(CONST.SCREENS.AUTHENTICATION);
      } else if (status === CONST.RESPONSES.FAILED) {
        setIsDeletingAccount(false);
        ToastMessage.error(deleteRes.response?.message, 3000);
        dispatch(clearDeleteAccRes());
      }
    };
    deleteAccountSuccess();
  }, [deleteRes, dispatch]);

  /* ----------------------------------------------------------------
MODAL VISIBILITY & PROFILE ITEMS
------------------------------------------------------------------- */

  const handleDelete = useCallback(() => {
    setModalType('delete');
    setModalVisible(true);
  }, []);
  const handleLogout = useCallback(() => {
    setModalType('logout');
    setModalVisible(true);
  }, []);

  const actionItems = useMemo(
    () => [
      {
        id: '1',
        title: t(i18nKeys.LABELS.MY_POSTS),
        icon: ICONS.MY_POSTS,
        onPress: () => {
          navigate(CONST.SCREENS.PROFILE.MY_POSTS);
        },
      },
      {
        id: '2',
        title: t(i18nKeys.LABELS.BUSINESS_DEALS),
        icon: ICONS.MY_BUSINESS,
        onPress: () => {
          navigate(CONST.SCREENS.PROFILE.MY_BUSINESS);
        },
      },
      {
        id: '3',
        title: t(i18nKeys.TEXTS.PRIVACY_POLICY),
        icon: ICONS.PRIVACY_POLICY,
        onPress: () => navigate(CONST.SCREENS.PROFILE.PRIVACY_POLICY),
      },
      {
        id: '4',
        title: t(i18nKeys.LABELS.HELP_SUPPORT),
        icon: ICONS.HELP_SUPPORT,
        onPress: () => navigate(CONST.SCREENS.PROFILE.HELP_SUPPORT),
      },
      {
        id: '5',
        title: t(i18nKeys.TEXTS.TANDC),
        icon: ICONS.TERMS_CONDITIONS,
        onPress: () => navigate(CONST.SCREENS.PROFILE.TERMS),
      },
      {
        id: '6',
        title: t(i18nKeys.LABELS.NOTIFICATIONS),
        icon: ICONS.NOTIFICATION,
        isSwitch: true,
        value: notificationOn,
        onToggle: handleToggling,
        onPress: () => navigate(CONST.SCREENS.PROFILE.NOTIFICATIONS),
      },
      {
        id: '7',
        title: t(i18nKeys.LABELS.DELETE_ACCOUNT),
        icon: ICONS.DELETE_ACCOUNT,
        isDestructive: true,
        onPress: handleDelete,
      },
      {
        id: '8',
        title: t(i18nKeys.LABELS.LOGOUT),
        icon: ICONS.LOGOUT,
        isLogout: true,
        onPress: handleLogout,
      },
    ],
    [handleDelete, handleLogout, handleToggling, notificationOn],
  );
  return (
    <View
      style={[
        styles.mainContainer,
        isActionInProgress && { backgroundColor: COLORS.WHITE_10 },
      ]}
    >
      <ImageBackground
        source={IMAGES.PROFILE_BG}
        resizeMode="cover"
        style={styles.headerBackground}
      >
        <SafeAreaView
          edges={['top']}
          style={styles.safeAreaHeader}
          // onLayout={event => {
          //   const nextHeight = event.nativeEvent.layout.height;
          //   setViewportHeight(current =>
          //     current === nextHeight ? current : nextHeight,
          //   );
          // }}
        >
          <View
            style={[
              styles.headerTopRow,
              isCompact && styles.compactHeaderTopRow,
            ]}
          >
            <Text style={styles.headerTitle}>
              {t(i18nKeys.HEADERS.PROFILE)}
            </Text>
            <TouchableOpacity
              style={styles.editButton}
              activeOpacity={0.8}
              onPress={() => navigate(CONST.SCREENS.PROFILE.EDIT_PROFILE)}
            >
              <Image source={ICONS.EDIT_PROFILE} resizeMode="contain" />
            </TouchableOpacity>
          </View>
          <View
            style={[styles.mainContent, isCompact && styles.compactMainContent]}
          >
            <View
              style={[
                styles.profileCardContainer,
                isCompact && styles.compactProfileCard,
              ]}
            >
              <View
                style={[
                  styles.avatarWrapper,
                  isCompact && styles.compactAvatarWrapper,
                ]}
              >
                <Image
                  source={imageSource}
                  resizeMode="cover"
                  style={styles.avatarImage}
                />
              </View>
              <Text style={styles.userName}>
                {profileData?.full_name || t(i18nKeys.TEXTS.FETCHING)}
              </Text>
              <Text style={styles.userPhone}>
                {profileData
                  ? `${profileData.country_code} ${profileData.phone_number}`
                  : t(i18nKeys.TEXTS.FETCHING)}
              </Text>
            </View>
            <View style={styles.gridContainer}>
              {actionItems.map(item => (
                <ProfileCard
                  key={item.id}
                  item={item}
                  isCompact={isCompact}
                  switchValue={item.isSwitch ? notificationOn : undefined}
                  onToggle={item.isSwitch ? handleToggling : undefined}
                />
              ))}
            </View>
            <Text
              style={[
                styles.versionText,
                isCompact && styles.compactVersionText,
              ]}
            >
              {t(i18nKeys.TEXTS.APP_VERSION)}{' '}
              <Text style={styles.versionNumber}>
                {APP.readableVersion || '0.1.0'}
              </Text>
            </Text>
          </View>
        </SafeAreaView>
        {modalVisible && (
          <DestructiveModal
            visible={modalVisible}
            icon={
              modalType === 'delete'
                ? ICONS.DELETE_ACCOUNT_MODAL
                : ICONS.LOGOUT_MODAL
            }
            title={
              modalType === 'delete'
                ? t(i18nKeys.MODALS.DELETE)
                : t(i18nKeys.MODALS.LOGOUT)
            }
            actionText={
              modalType === 'delete'
                ? t(i18nKeys.BUTTONS.DELETE)
                : t(i18nKeys.BUTTONS.LOGOUT)
            }
            onCancel={() => setModalVisible(false)}
            onAction={() => {
              setModalVisible(false);
              if (modalType === 'delete') {
                setIsDeletingAccount(true);
                dispatch(deleteAccRequest());
              } else {
                setIsLoggingOut(true);
                dispatch(logoutRequest());
              }
            }}
          />
        )}
        {isActionInProgress && (
          <Modal
            visible={isActionInProgress}
            animationType="fade"
            onRequestClose={() => {}}
          >
            <View style={styles.logoutLoaderContainer}>
              <Loader size="large" />
            </View>
          </Modal>
        )}
      </ImageBackground>
    </View>
  );
};

export default Profile;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  logoutLoaderContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE_10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBackground: {
    width: '100%',
    height: '100%',
  },
  safeAreaHeader: {
    flex: 1,
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: METRICS.ms(14),
    position: 'relative',
  },
  compactHeaderTopRow: {
    marginTop: 0,
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  editButton: {
    position: 'absolute',
    top: -5,
    right: 5,
    width: METRICS.s(50),
    height: METRICS.s(50),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  editIcon: {
    width: '100%',
    height: '100%',
  },
  mainContent: {
    paddingHorizontal: METRICS.ms(20),
    marginTop: METRICS.s(15),
  },
  compactMainContent: {
    paddingHorizontal: METRICS.ms(16),
    marginTop: METRICS.s(6),
  },
  profileCardContainer: {
    alignItems: 'center',
    marginBottom: METRICS.ms(10),
  },
  compactProfileCard: {
    marginBottom: METRICS.ms(20),
  },
  avatarWrapper: {
    width: METRICS.s(95),
    height: METRICS.s(95),
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.WHITE,
    overflow: 'hidden',
    backgroundColor: COLORS.WHITE,
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 6,
    marginBottom: METRICS.ms(15),
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  compactAvatarWrapper: {
    width: METRICS.s(76),
    height: METRICS.s(76),
    marginBottom: METRICS.ms(8),
  },
  userName: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.Bold,
    marginBottom: METRICS.ms(2),
    color: COLORS.TEXT_DARK,
  },
  userPhone: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cardItem: {
    justifyContent: 'space-between',
    width: '48%',
    height: METRICS.s(82),
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    borderBottomColor: COLORS.PRIMARY,
    padding: METRICS.ms(12),
    marginBottom: METRICS.ms(10),
    position: 'relative',
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.BOTTOM_BORDER,
    shadowColor: COLORS.PRIMARY,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  compactCardItem: {
    height: METRICS.s(68),
    padding: METRICS.ms(8),
    marginBottom: METRICS.ms(12),
  },
  cardIconBox: {
    marginBottom: METRICS.ms(1),
  },
  cardIcon: {
    width: METRICS.s(30),
    height: METRICS.s(30),
  },
  compactCardIcon: {
    width: METRICS.s(26),
    height: METRICS.s(26),
  },
  cardTitle: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'right',
    //alignItems: 'flex-end',
    marginBottom: METRICS.ms(4),
  },
  destructiveText: {
    color: COLORS.RED,
  },
  switchStyle: {
    position: 'absolute',
    right: METRICS.ms(12),
    top: METRICS.ms(16),
    transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }],
  },
  compactSwitchStyle: {
    right: METRICS.ms(8),
    top: METRICS.ms(12),
    transform: [{ scaleX: 0.7 }, { scaleY: 0.7 }],
  },
  toggleButton: {
    width: METRICS.s(45),
    height: METRICS.s(24),
  },
  versionText: {
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.ms(10),
  },
  compactVersionText: {
    marginTop: METRICS.ms(4),
  },
  versionNumber: {
    color: COLORS.PRIMARY,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
});
