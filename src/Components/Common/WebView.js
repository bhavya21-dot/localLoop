import { StyleSheet, Text, View, TouchableOpacity, Modal } from 'react-native';
import React from 'react';
import { WebView } from 'react-native-webview';
import { Typography, METRICS, COLORS } from '../../Config/AppStyling';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import ModalToastHost from './ModalToastHost';

const Webview = ({ visible, url, title, onClose }) => {
  const { t } = useTranslation();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{title}</Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeButton}
            activeOpacity={0.8}
          >
            <Text style={styles.closeText}>{t(i18nKeys.BUTTONS.DONE)}</Text>
          </TouchableOpacity>
        </View>

        <WebView source={{ uri: url }} style={styles.webview} />
      </SafeAreaView>
      {visible ? <ModalToastHost /> : null}
    </Modal>
  );
};

export default Webview;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    paddingVertical: METRICS.ms(12),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
  },
  headerTitle: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  closeButton: {
    padding: METRICS.ms(4),
  },
  closeText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  webview: {
    flex: 1,
  },
});
