import Toast, { BaseToast, ErrorToast } from 'react-native-toast-message';
import { ICONS } from '../Config';
import { COLORS, METRICS, Typography } from '../Config/AppStyling';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View, Image, Text } from 'react-native';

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
  tomatoToast: ({ text1, text2, props }) => {
    let messageType = props.messageType;
    let icon = props.icon;
    let color = props.color;

    return (
      <SafeAreaView style={styles.safeareaView}>
        <View style={styles.root}>
          <Image source={icon} style={styles.image} />
          <View>
            <Text style={styles.text1}>{text1}</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  },
};

export default { success, info, error };

const styles = StyleSheet.create({
  safeareaView: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.WHITE,
    justifyContent: 'center',
    paddingBottom: 0,
  },
  root: {
    paddingBottom: Platform.OS == 'android' ? METRICS.ms(15) : METRICS.ms(10),
    paddingTop: Platform.OS == 'android' ? METRICS.ms(15) : METRICS.ms(5),
    paddingLeft: METRICS.ms(5),
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingRight: METRICS.ms(40),
  },
  image: {
    width: METRICS.ms(30),
    height: METRICS.ms(30),
    marginRight: METRICS.ms(10),
    tintColor: COLORS.WHITE,
  },
  text1: {
    fontFamily: Typography.fontFamily.Primary.Medium,
    fontSize: Typography.fontSizes.fs13,
    lineHeight: METRICS.ms(16),
    paddingRight: METRICS.ms(10),
    color: COLORS.WHITE,
  },
});
