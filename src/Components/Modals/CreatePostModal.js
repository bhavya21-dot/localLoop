import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  Image,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ICONS } from '../../Config';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { Button } from '../Common';
import ModalToastHost from '../Common/ModalToastHost';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';

const OPTIONS = [
  {
    id: 'question',
    label: 'Question',
    selectedIcon: ICONS.QUESTION_SELECTED,
    unselectedIcon: ICONS.QUESTION,
  },
  {
    id: 'free_items',
    label: 'Free Items',
    selectedIcon: ICONS.FREE_ITEMS_SELECTED,
    unselectedIcon: ICONS.FREE_ITEMS,
  },
  {
    id: 'borrow',
    label: 'Borrow',
    selectedIcon: ICONS.BORROW_SELECTED,
    unselectedIcon: ICONS.BORROW,
  },
  {
    id: 'swap',
    label: 'Swap',
    selectedIcon: ICONS.SWAP_SELECTED,
    unselectedIcon: ICONS.SWAP,
  },
  {
    id: 'tips',
    label: 'Tips',
    selectedIcon: ICONS.TIPS_SELECTED,
    unselectedIcon: ICONS.TIPS,
  },
  {
    id: 'local_bargains',
    label: 'Local Bargains',
    selectedIcon: ICONS.BARGAIN_SELECTED,
    unselectedIcon: ICONS.BARGAIN,
  },
];

const CreatePostModal = ({
  visible,
  initialSelected = 'question',
  onClose,
  onContinue,
}) => {
  /* ----------------------------------------------------------------
  SCREEN STATE & DERIVED DATA
  -------------------------------------------------------------------*/

  const [selectedId, setSelectedId] = useState(initialSelected);

  useEffect(() => {
    if (visible) {
      setSelectedId(initialSelected);
    }
  }, [visible, initialSelected]);

  const selectedOption = useMemo(
    () => OPTIONS.find(item => item.id === selectedId) || null,
    [selectedId],
  );

  /* ----------------------------------------------------------------
  SELECTION & CONTINUE ACTIONS
  -------------------------------------------------------------------*/

  const handleSelectOption = useCallback(optionId => {
    setSelectedId(optionId);
  }, []);

  const handleContinue = useCallback(() => {
    if (!selectedOption) return;
    onContinue?.(selectedOption);
  }, [onContinue, selectedOption]);

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdrop}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.sheetContainer}>
                <View style={styles.headerRow}>
                  <View style={styles.headerSpacer} />
                  <Text style={styles.title}>
                    {t(i18nKeys.HEADERS.CREATE_POST)}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeButton}
                    activeOpacity={0.8}
                    onPress={onClose}
                    hitSlop={styles.hitSlop}
                  >
                    <Image source={ICONS.MODAL_CLOSE} resizeMode="cover" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.subtitle}>
                  {t(i18nKeys.TEXTS.CREATE_POST)}
                </Text>

                <View style={styles.grid}>
                  {OPTIONS.map(item => {
                    const isSelected = item.id === selectedId;
                    const iconSource = isSelected
                      ? item.selectedIcon
                      : item.unselectedIcon;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.optionCard,
                          isSelected
                            ? styles.optionCardSelected
                            : styles.optionCardUnselected,
                        ]}
                        activeOpacity={0.85}
                        onPress={() => handleSelectOption(item.id)}
                      >
                        <Image
                          source={iconSource}
                          resizeMode="contain"
                          style={styles.optionIcon}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.optionLabel,
                            isSelected
                              ? styles.optionLabelSelected
                              : styles.optionLabelUnselected,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.footerContainer}>
                  <Button
                    title={t(i18nKeys.BUTTONS.CONTINUE)}
                    onPress={handleContinue}
                    disabled={!selectedId}
                    buttonStyle={styles.continueButton}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
        {visible ? <ModalToastHost /> : null}
      </Modal>
    </>
  );
};

export default CreatePostModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: COLORS.MODAL_OVERLAY,
    paddingHorizontal: METRICS.ms(20),
  },
  sheetContainer: {
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(15),
    paddingTop: METRICS.ms(10),
    paddingHorizontal: METRICS.ms(8),
    paddingBottom: METRICS.ms(20),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: METRICS.s(28),
    height: METRICS.s(28),
  },
  title: {
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
  },
  closeButton: {
    width: METRICS.s(28),
    height: METRICS.s(28),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconText: {
    fontSize: METRICS.ms(13),
    color: COLORS.WHITE,
    fontWeight: '700',
    lineHeight: METRICS.ms(15),
  },
  subtitle: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(20),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: METRICS.ms(10),
    marginBottom: METRICS.ms(20),
  },
  optionCard: {
    width: '31.5%',
    height: METRICS.s(55),
    borderRadius: METRICS.ms(10),
    borderWidth: METRICS.ms(1),
    borderColor: COLORS.BOTTOM_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(4),
    backgroundColor: COLORS.PURPLE_LIGHT,
  },
  optionCardSelected: {
    backgroundColor: COLORS.PRIMARY,
  },
  optionCardUnselected: {
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  optionIcon: {
    width: METRICS.s(22),
    height: METRICS.s(22),
    marginBottom: METRICS.ms(4),
  },
  optionLabel: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    textAlign: 'center',
  },
  optionLabelSelected: {
    color: COLORS.WHITE,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  optionLabelUnselected: {
    color: COLORS.TEXT_DARK,
  },
  footerContainer: {
    alignItems: 'center',
  },
  continueButton: {
    borderRadius: METRICS.ms(14),
    height: METRICS.s(48),
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
