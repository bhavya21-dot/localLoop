import {
  Alert,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useState } from 'react';
import { CONST, ICONS, IMAGES } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { SafeAreaView } from 'react-native-safe-area-context';
import { navigate } from '../../Helpers';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { DestructiveModal } from '../../Components/Modals';

const Profile = () => {
  const { t } = useTranslation();
  const [notificationOn, setNotificationOn] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('delete');

  const handleDelete = () => {
    setModalType('delete'), setModalVisible(true);
  };
  const handleLogout = () => {
    setModalType('logout'), setModalVisible(true);
  };

  const actionItems = [
    {
      id: '1',
      title: t(i18nKeys.LABELS.MY_POSTS),
      icon: ICONS.MY_POSTS,
      onPress: () => {},
    },
    {
      id: '2',
      title: t(i18nKeys.LABELS.BUSINESS_DEALS),
      icon: ICONS.MY_BUSINESS,
      onPress: () => {},
    },
    {
      id: '3',
      title: t(i18nKeys.TEXTS.PRIVACY_POLICY),
      icon: ICONS.PRIVACY_POLICY,
      onPress: () => {},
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
      onPress: () => {},
    },
    {
      id: '6',
      title: t(i18nKeys.LABELS.NOTIFICATIONS),
      icon: ICONS.NOTIFICATION,
      isSwitch: true,
      value: notificationOn,
      onToggle: () => setNotificationOn(!notificationOn),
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
  ];
  return (
    <View style={styles.mainContainer}>
      <ImageBackground
        source={IMAGES.PROFILE_BG}
        resizeMode="cover"
        style={styles.headerBackground}
      >
        <SafeAreaView edges={['top']} style={styles.safeAreaHeader}>
          <View style={styles.headerTopRow}>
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

          <View style={styles.mainContent}>
            <View style={styles.profileCardContainer}>
              <View style={styles.avatarWrapper}>
                <Image
                  source={ICONS.PROFILE_PLACEHOLDER}
                  resizeMode="cover"
                  style={styles.avatarImage}
                />
              </View>
              <Text style={styles.userName}>Adam Peterson</Text>
              <Text style={styles.userPhone}>1234567898</Text>
            </View>

            <View style={styles.gridContainer}>
              {actionItems.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.cardItem}
                  activeOpacity={item.isSwitch ? 1 : 0.8}
                  onPress={item.onPress}
                >
                  <View style={styles.cardIconBox}>
                    <Image
                      source={item.icon}
                      resizeMode="contain"
                      style={styles.cardIcon}
                    />
                  </View>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  {item.isSwitch && (
                    <TouchableOpacity
                      style={styles.switchStyle}
                      onPress={item.onToggle}
                    >
                      <Image
                        source={item.value ? ICONS.TOGGLE_ON : ICONS.TOGGLE_OFF}
                        resizeMode="cover"
                        style={styles.toggleButton}
                      />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.versionText}>
              {t(i18nKeys.TEXTS.APP_VERSION)}{' '}
              <Text style={styles.versionNumber}>0.0.0</Text>
            </Text>
          </View>
        </SafeAreaView>

        <DestructiveModal
          visible={modalVisible}
          icon={
            modalType === 'delete'
              ? ICONS.DELETE_ACCOUNT_MODAL
              : ICONS.LOGOUT_MODAL
          }
          title={
            modalType === 'delete'
              ? 'Are you sure you want to delete this account?'
              : 'Are you sure you want to logout?'
          }
          cancelText="CANCEL"
          actionText={modalType === 'delete' ? 'DELETE' : 'LOGOUT'}
          onCancel={() => setModalVisible(false)}
          onAction={() => {
            setModalVisible(false);
            if (modalType === 'delete') {
            } else {
            }
          }}
        />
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
  headerBackground: {
    width: '100%',
    height: '100%',
  },
  safeAreaHeader: {
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: METRICS.ms(10),
    position: 'relative',
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  editButton: {
    position: 'absolute',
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
    marginTop: METRICS.s(10),
  },
  profileCardContainer: {
    alignItems: 'center',
    marginBottom: METRICS.ms(10),
  },
  avatarWrapper: {
    width: METRICS.s(85),
    height: METRICS.s(85),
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
    marginBottom: METRICS.ms(10),
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  userName: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.Bold,
    marginBottom: METRICS.ms(2),
  },
  userPhone: {
    fontSize: Typography.fontSizes.fs13,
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
    height: METRICS.s(80),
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
  cardIconBox: {
    marginBottom: METRICS.ms(1),
  },
  cardIcon: {
    width: METRICS.s(26),
    height: METRICS.s(26),
  },
  cardTitle: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    textAlign: 'right',
    alignItems: 'flex-end',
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
  toggleButton: {
    width: METRICS.s(45),
    height: METRICS.s(24),
  },
  versionText: {
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_MUTED,
    marginTop: METRICS.ms(10),
  },
  versionNumber: {
    color: COLORS.PRIMARY,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
