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
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  GLOBAL,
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
  apiSlice,
  useDeleteAccountMutation,
  useGetProfileQuery,
  useGetMasterDetailsQuery,
  useLogoutMutation,
  useUpdateNotificationSettingsMutation,
} from '../../../Redux/APIs';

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
      <Text
        style={[
          styles.cardTitle,
          (item.isDestructive || item.isLogout) && styles.destructiveText,
        ]}
      >
        {item.title}
      </Text>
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
  const userToken = useSelector(state => state.auth?.userToken);
  const activeToken = userToken ?? GLOBAL.userToken;
  const { data: masterData } = useGetMasterDetailsQuery();

  const {
    data: profileResponse,
    error: profileError,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useGetProfileQuery(undefined, {
    skip: !activeToken,
  });

  const [updateNotificationSettings, { isLoading: isUpdatingNotifications }] =
    useUpdateNotificationSettingsMutation();

  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [deleteAccount, { isLoading: isDeletingAccount }] =
    useDeleteAccountMutation();

  const profileData = useMemo(
    () =>
      profileResponse?.response?.data ??
      profileResponse?.response ??
      profileResponse?.data ??
      profileResponse,
    [profileResponse],
  );

  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const baseUrl = String(mediaBaseUrl?.baseUrl ?? '').replace(/\/+$/, '');
  const folder = String(
    mediaBaseUrl?.profile_image ??
      mediaBaseUrl?.profileImage ??
      'profile-image',
  ).replace(/^\/+|\/+$/g, '');
  const rawImage = String(
    profileData?.profile_image ??
      profileData?.profileImage ??
      profileData?.avatar ??
      profileData?.image ??
      '',
  ).trim();

  const imageSource = useMemo(() => {
    if (!rawImage || rawImage === 'null' || rawImage === 'undefined') {
      return ICONS.PROFILE_PLACEHOLDER;
    }
    if (/^(https?:\/\/|file:\/\/|content:\/\/)/i.test(rawImage)) {
      return { uri: rawImage };
    }
    if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
      return ICONS.PROFILE_PLACEHOLDER;
    }
    const cleanName = rawImage.replace(/^\/+/, '');
    const key =
      cleanName.includes('/') || cleanName.startsWith(`${folder}/`)
        ? cleanName
        : `${folder}/${cleanName}`;
    return { uri: `${baseUrl}/${key}` };
  }, [baseUrl, folder, rawImage]);

  const [notificationOn, setNotificationOn] = useState(true);
  const [hasSyncedNotificationFlag, setHasSyncedNotificationFlag] =
    useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('delete');
  const isActionInProgress = isLoggingOut || isDeletingAccount;
  const isCompact = height - insets.top - insets.bottom - METRICS.s(60) < 620;

  useFocusEffect(
    useCallback(() => {
      if (activeToken) {
        refetchProfile();
      }
    }, [activeToken, refetchProfile]),
  );

  useEffect(() => {
    if (!profileData || hasSyncedNotificationFlag) return;
    if (profileData?.is_notifications_on === undefined) return;
    setNotificationOn(
      profileData.is_notifications_on === true ||
        Number(profileData.is_notifications_on) === 1,
    );
    setHasSyncedNotificationFlag(true);
  }, [hasSyncedNotificationFlag, profileData]);

  useEffect(() => {
    if (!isProfileError) return;
    const status = profileError?.status ?? profileError?.data?.status;
    if (Number(status) === 401) return;
    ToastMessage.error(
      profileError?.data?.message || t(i18nKeys.ERROR.NO_SERVICE),
      3000,
    );
  }, [isProfileError, profileError]);

  const handleToggling = useCallback(async () => {
    if (isUpdatingNotifications) return;

    const previous = notificationOn;
    const next = !notificationOn;
    const desiredFlag = next ? 1 : 0;

    setNotificationOn(next);
    setHasSyncedNotificationFlag(true);

    try {
      const response = await updateNotificationSettings({
        desired_is_notifications_on: desiredFlag,
      }).unwrap();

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
          : desiredFlag);

      setNotificationOn(Number(confirmedValue) === 1);
    } catch (error) {
      setNotificationOn(previous);
      ToastMessage.error(
        error?.data?.message ||
          error?.message ||
          t(i18nKeys.ERROR.NO_NOTIFICATION),
      );
    }
  }, [isUpdatingNotifications, notificationOn, updateNotificationSettings]);

  const handleDelete = useCallback(() => {
    setModalType('delete');
    setModalVisible(true);
  }, []);

  const handleLogout = useCallback(() => {
    setModalType('logout');
    setModalVisible(true);
  }, []);

  const handleConfirmDestructive = useCallback(async () => {
    const isDelete = modalType === 'delete';
    setModalVisible(false);

    try {
      if (isDelete) {
        await deleteAccount().unwrap();
      } else {
        await logout().unwrap();
      }
      GLOBAL.userToken = null;
      await reduxStorage.removeItem('user-token');
      dispatch(apiSlice.util.resetApiState());
      replace(CONST.SCREENS.AUTHENTICATION);
    } catch (error) {
      const payload = error?.data ?? error;
      if (typeof payload === 'string' && payload.trim().startsWith('<')) {
        ToastMessage.error(t(i18nKeys.ERROR.NO_SERVICE), 3000);
        return;
      }
      if (isDelete) {
        ToastMessage.error(
          error?.data?.message ||
            error?.message ||
            t(i18nKeys.ERROR.NO_SERVICE),
          3000,
        );
      } else {
        handleFailResponse(payload, 3000);
      }
    }
  }, [deleteAccount, dispatch, logout, modalType]);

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
        <SafeAreaView edges={['top']} style={styles.safeAreaHeader}>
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
                  onError={e => {
                    console.log(
                      'Profile avatar error:',
                      e.nativeEvent?.error,
                      imageSource,
                    );
                  }}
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
            onAction={handleConfirmDestructive}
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
    //marginTop: METRICS.ms(14),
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
