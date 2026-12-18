import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from 'i18next';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { i18nKeys } from '../../i18n/locales/keys';

const PANEL_WIDTH = METRICS.s(150);
const PANEL_HEIGHT = METRICS.s(46);
const GAP = METRICS.ms(10);
const EDGE = METRICS.ms(12);

const CommentActionMenu = ({
  visible,
  x,
  y,
  isOwner,
  onClose,
  onReport,
  onDelete,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [visible, progress]);

  const left = Math.min(
    Math.max(x - PANEL_WIDTH / 2, EDGE),
    width - PANEL_WIDTH - EDGE,
  );
  const above = y - PANEL_HEIGHT - GAP;
  const top =
    above >= insets.top + EDGE
      ? above
      : Math.min(y + GAP, height - insets.bottom - PANEL_HEIGHT - EDGE);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[
            styles.panel,
            {
              top,
              left,
              opacity: progress,
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.85, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Pressable
            style={styles.action}
            onPress={isOwner ? onDelete : onReport}
          >
            <Text style={[styles.actionText, isOwner && styles.deleteText]}>
              {isOwner ? t(i18nKeys.BUTTONS.DELETE) : t(i18nKeys.LABELS.REPORT)}
            </Text>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

export default CommentActionMenu;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(14),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textTransform: 'uppercase',
  },
  deleteText: {
    color: COLORS.RED,
  },
});
