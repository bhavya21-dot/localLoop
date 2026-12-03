import { StyleSheet, Text, View, Image } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';

const Header = ({
  title,
  isLogo = false,
  logo,
  subtitle,
  imageStyle,
  logoStyles,
  logoContainerStyles,
  containerStyles,
}) => {
  return (
    <View style={[styles.headerContainer, containerStyles]}>
      {isLogo && (
        <View style={[styles.logoWrapper, logoContainerStyles]}>
          <Image
            source={logo}
            resizeMode="contain"
            style={imageStyle ? imageStyle : [styles.logoImage, logoStyles]}
          />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  headerContainer: {
    alignItems: 'center',
    marginTop: METRICS.ms(35),
    marginBottom: METRICS.ms(20),
  },
  logoWrapper: {
    width: '100%',
    height: METRICS.s(70),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(40),
  },
  logoImage: {
    width: '75%',
    height: '100%',
  },
  title: {
    fontSize: Typography.fontSizes.fs16,
    lineHeight: METRICS.ms(32),
    color: COLORS.TEXT_PRIMARY,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs14,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    letterSpacing: 0.4,
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
});
