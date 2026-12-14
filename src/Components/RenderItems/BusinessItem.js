import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Linking,
  Animated,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONST, ICONS } from '../../Config';
import { COLORS, Typography, METRICS } from '../../Config/AppStyling';
import React, { useCallback, useRef, useState } from 'react';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { navigate, ToastMessage } from '../../Helpers';
import { ExpandableText } from '../Common';

const BUBBLE_SIZE = 48;
const BUBBLE_LIFT = 64;

const BusinessItem = ({
  item,
  onLocation,
  onPress,
  disableNavigation = false,
  activeOpacity = 0.75,
  onDelete,
  isDetails,
}) => {
  const insets = useSafeAreaInsets();
  const [popup, setPopup] = useState(null);
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const address = item?.address;
  const addressLabel =
    typeof address === 'string'
      ? address
      : address?.full_address ||
        [
          [address?.city, address?.state, address?.country]
            .filter(Boolean)
            .join(', '),
          address?.zipcode,
        ]
          .filter(Boolean)
          .join(', ');
  const districtLabel = Array.isArray(item?.districts)
    ? item.districts
        .map(district => district?.district_code || district?.district)
        .filter(Boolean)
        .join(', ')
    : '';
  const phoneNumber = [item?.country_code, item?.phone_number]
    .filter(Boolean)
    .join(' ');

  const canOpenLink = async (url, msg) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        ToastMessage.error(msg, 2500);
        return;
      }
      await Linking.openURL(url);
    } catch (error) {
      console.log('Failed to open URL:', url, error);
      ToastMessage.error(msg, 2500);
      return;
    }
  };

  const handleCall = () => {
    canOpenLink(
      `tel:${phoneNumber}`,
      `Calling isn't available on this device.`,
    );
  };

  const handleItemPress = () => {
    if (onPress) {
      onPress(item);
      return;
    }

    navigate(CONST.SCREENS.BUSINESS.BUSINESS_DETAILS, {
      id: item?.id,
      business: item,
    });
  };

  const handleLongPress = useCallback(
    e => {
      if (!onDelete) return;

      const { pageX, pageY } = e.nativeEvent;
      const x = Math.min(
        Math.max(pageX - BUBBLE_SIZE / 2, 12),
        METRICS.screenWidth - BUBBLE_SIZE - 12,
      );
      const y = Math.max(pageY - BUBBLE_LIFT, insets.top + 8);

      scale.setValue(0.6);
      opacity.setValue(0);
      setPopup({ x, y });
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          friction: 6,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [insets.top, onDelete, opacity, scale, METRICS.screenWidth],
  );

  const closePopup = useCallback(() => setPopup(null), []);

  const handleDeletePress = useCallback(() => {
    setPopup(null);
    onDelete?.(item);
  }, [item, onDelete]);

  return (
    <>
      <TouchableOpacity
        style={styles.card}
        onPress={disableNavigation ? undefined : handleItemPress}
        activeOpacity={activeOpacity}
        onLongPress={onDelete ? handleLongPress : undefined}
        delayLongPress={350}
      >
        <View style={styles.cardHeader}>
          <ExpandableText
            text={item?.business_name || t(i18nKeys.TEXTS.BRAND)}
            maxLines={1}
            style={styles.cardTitleText}
            containerStyle={styles.cardTitle}
            disabled={!isDetails}
          />
          {!!phoneNumber && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleCall}
              hitSlop={styles.hitslop}
            >
              <Text style={styles.phoneNumber} numberOfLines={1}>
                {phoneNumber}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.districtRow}>
          <Text style={styles.districtText} numberOfLines={1}>
            {districtLabel}
          </Text>
          <TouchableOpacity
            style={styles.locationIconContainer}
            onPress={onLocation}
            activeOpacity={0.85}
          >
            <Image
              source={ICONS.LOCATION_STORE}
              resizeMode="contain"
              style={styles.locationIcon}
            />
          </TouchableOpacity>
        </View>

        {!!addressLabel && (
          <Text
            style={styles.addressText}
            numberOfLines={isDetails ? undefined : 1}
          >
            {addressLabel}
          </Text>
        )}
        {!!item?.description && (
          <ExpandableText
            text={item.description}
            maxLines={2}
            style={styles.descriptionText}
            disabled={!isDetails}
          />
        )}
      </TouchableOpacity>

      <Modal
        transparent
        visible={Boolean(popup)}
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={closePopup}>
          {popup ? (
            <Animated.View
              style={[
                styles.deleteBubble,
                {
                  left: popup.x,
                  top: popup.y,
                  opacity,
                  transform: [{ scale }],
                },
              ]}
            >
              <TouchableOpacity
                style={styles.deleteTouch}
                activeOpacity={0.8}
                onPress={handleDeletePress}
              >
                <Image
                  source={ICONS.DELETE_POST_MODAL}
                  resizeMode="contain"
                  style={styles.deleteIcon}
                />
              </TouchableOpacity>
            </Animated.View>
          ) : null}
        </Pressable>
      </Modal>
    </>
  );
};

export default React.memo(BusinessItem);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(12),
    borderWidth: 1,
    borderColor: COLORS.LIGHT_BLUE_10,
    paddingHorizontal: METRICS.ms(14),
    paddingVertical: METRICS.ms(10),
    marginBottom: METRICS.ms(12),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    flex: 1,
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginRight: METRICS.ms(8),
  },
  cardTitleText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  phoneNumber: {
    flexShrink: 0,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  districtRow: {
    minHeight: METRICS.s(28),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: METRICS.ms(2),
  },
  districtText: {
    flex: 1,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  locationIconContainer: {
    position: 'absolute',
    right: 0,
    top: METRICS.ms(2),
    width: METRICS.s(26),
    height: METRICS.s(28),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationIcon: {
    width: '100%',
    height: '100%',
  },
  addressText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.ms(3),
  },
  descriptionText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    lineHeight: METRICS.ms(16),
    marginTop: METRICS.ms(4),
  },
  deleteBubble: {
    position: 'absolute',
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    backgroundColor: COLORS.WHITE,
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  deleteTouch: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIcon: {
    width: METRICS.s(22),
    height: METRICS.s(22),
  },
  hitslop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
