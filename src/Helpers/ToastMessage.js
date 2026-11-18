import Toast, { BaseToast, ErrorToast } from 'react-native-toast-message';
import { ICONS } from '../Config';
import { COLORS, METRICS, Typography } from '../Config/AppStyling';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View, Image, Text, Platform } from 'react-native';

export const success = (
  text1 = '',
  visibilityTime,
  text2 = '',
  messageType = 'success',
  icon = ICONS.SUCCESS,
  color = COLORS.SUCCESSTOAST,
) => {
  Toast.show({
    type: 'tomatoToast',
    text1: text1,
    text2: text2,
    props: {
      messageType: messageType,
      icon: icon,
      color: color,
    },
    position: 'top',
    topOffset: 0,
    visibilityTime: visibilityTime,
  });
};

export const info = (
  text1 = '',
  visibilityTime,
  text2 = '',
  messageType = 'info',
  icon = ICONS.WARNING,
  color = COLORS.INFO,
) => {
  Toast.show({
    type: 'tomatoToast',
    text1: text1,
    text2: text2,
    props: {
      messageType: messageType,
      icon: icon,
      color: color,
    },
    position: 'top',
    topOffset: 0,
    visibilityTime: visibilityTime,
  });
};

export const error = (
  text1 = '',
  visibilityTime,
  text2 = '',
  messageType = 'error',
  icon = ICONS.WARNING,
  color = COLORS.TOMATO,
) => {
  Toast.show({
    type: 'tomatoToast',
    text1: text1,
    text2: text2,
    props: {
      messageType: messageType,
      icon: icon,
      color: color,
    },
    position: 'top',
    topOffset: 0,
    visibilityTime: visibilityTime,
  });
};

export const toastConfig = {
  success: props => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: COLORS.PURPLE }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: Typography.fontSizes.fs15,
        color: COLORS.WHITE,
        fontFamily: Typography.fontFamily.Primary.SemiBold,
      }}
    />
  ),

  error: props => (
    <ErrorToast
      {...props}
      text1Style={{ fontSize: Typography.fontSizes.fs17 }}
      text2Style={{ fontSize: Typography.fontSizes.fs15 }}
    />
  ),
  tomatoToast: ({ text1, props = {} }) => (
    <View
      style={[styles.root, { backgroundColor: props.color ?? COLORS.INFO }]}
    >
      {props.icon && <Image source={props.icon} style={styles.image} />}
      <Text style={styles.text1}>{text1}</Text>
    </View>
  ),
};

export default { success, info, error };

const styles = StyleSheet.create({
  root: {
    minHeight: METRICS.ms(80),
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: METRICS.ms(12),
    paddingTop: METRICS.ms(60),
    paddingBottom: METRICS.ms(20),
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: METRICS.ms(24),
    height: METRICS.ms(24),
    marginRight: METRICS.ms(10),
    tintColor: COLORS.WHITE,
  },
  text1: {
    flexShrink: 1,
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.WHITE,
  },
});
