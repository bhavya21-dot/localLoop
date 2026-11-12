import { StyleSheet, Text, View, Image } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';

const Header = ({
  title,
  isLogo = false,
  logo,
  subtitle,
  imageStyle,
  containerStyles,
}) => {
  return (
    <View style={[styles.headerContainer, containerStyles]}>
      {isLogo && (
        <View style={styles.logoWrapper}>
          <Image
            source={logo}
            resizeMode="contain"
            style={imageStyle ? imageStyle : styles.logoImage}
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
    marginVertical: METRICS.ms(20),
  },
  logoWrapper: {
    width: '100%',
    height: METRICS.s(70),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(40),
  },
  logoImage: {
    width: '70%',
    height: '100%',
  },
  title: {
    fontSize: Typography.fontSizes.fs17,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(6),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs13,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
    fontFamily: Typography.fontFamily.Primary.Medium,
  },
});
