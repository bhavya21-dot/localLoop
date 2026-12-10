import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { CONST, ICONS } from '../../Config';
import { COLORS, Typography, METRICS } from '../../Config/AppStyling';
import React from 'react';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { navigate, ToastMessage } from '../../Helpers';

const BusinessItem = ({
  item,
  onLocation,
  onPress,
  disableNavigation = false,
  activeOpacity = 0.75,
}) => {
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

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={disableNavigation ? undefined : handleItemPress}
      activeOpacity={activeOpacity}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item?.business_name || t(i18nKeys.TEXTS.BRAND)}
        </Text>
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
        <Text style={styles.addressText} numberOfLines={1}>
          {addressLabel}
        </Text>
      )}
      {!!item?.description && (
        <Text style={styles.descriptionText} numberOfLines={2}>
          {item.description}
        </Text>
      )}
    </TouchableOpacity>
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
  hitslop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
