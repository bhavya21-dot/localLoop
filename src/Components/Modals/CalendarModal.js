import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';

LocaleConfig.locales.en = {
  monthNames: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  monthNamesShort: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
  dayNames: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
  dayNamesShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  today: 'Today',
};
LocaleConfig.defaultLocale = 'en';

const toDateString = date => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const fromDateString = dateString => {
  if (!dateString) return null;
  const [y, m, d] = dateString.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

const CalendarDayItem = React.memo(
  ({ date, state, marking, minDateString, onPress }) => {
    const isBeforeMin = Boolean(
      minDateString && date.dateString < minDateString,
    );
    const isDisabled = state === 'disabled' || isBeforeMin;
    const isSelected = Boolean(marking?.selected) && !isBeforeMin;

    return (
      <TouchableOpacity
        activeOpacity={0.75}
        disabled={isDisabled}
        onPress={() => onPress(date.dateString)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected, disabled: isDisabled }}
        style={styles.dayCell}
      >
        <View
          style={[styles.dayCircle, isSelected && styles.selectedDayCircle]}
        >
          <Text
            style={[
              styles.dayText,
              isDisabled && styles.disabledDayText,
              isSelected && styles.selectedDayText,
            ]}
          >
            {date.day}
          </Text>
        </View>
      </TouchableOpacity>
    );
  },
);

const CalendarModal = ({
  visible,
  field = 'start',
  initialDate,
  onClose,
  onConfirm,
  minDate,
}) => {
  const [selectedDateString, setSelectedDateString] = useState(() =>
    toDateString(initialDate),
  );
  const [openMonth, setOpenMonth] = useState(
    () => toDateString(initialDate) || toDateString(new Date()),
  );
  useEffect(() => {
    if (!visible) return;
    const min = toDateString(minDate);
    let initial = toDateString(initialDate);
    if (initial && min && initial < min) initial = '';
    setSelectedDateString(initial);
    setOpenMonth(initial || min || toDateString(new Date()));
  }, [initialDate, minDate, visible]);

  const min = toDateString(minDate);

  const handleDayPress = useCallback(
    dateString => {
      if (min && dateString < min) return;
      setSelectedDateString(dateString);
    },
    [min],
  );
  const renderCustomDay = useCallback(
    ({ date, state, marking }) => (
      <CalendarDayItem
        date={date}
        state={state}
        marking={marking}
        minDateString={min}
        onPress={handleDayPress}
      />
    ),
    [handleDayPress, min],
  );
  const renderCustomArrow = useCallback(
    direction => (
      <View style={styles.arrowButton}>
        <Text style={styles.arrowText}>{direction === 'left' ? '‹' : '›'}</Text>
      </View>
    ),
    [],
  );

  const markedDates = useMemo(() => {
    if (!selectedDateString) return {};
    return {
      [selectedDateString]: { selected: true },
    };
  }, [selectedDateString]);

  const calendarTheme = useMemo(
    () => ({
      backgroundColor: COLORS.WHITE,
      calendarBackground: COLORS.WHITE,
      monthTextColor: COLORS.TEXT_DARK,
      textSectionTitleColor: COLORS.TEXT_MUTED,
      dayTextColor: COLORS.TEXT_DARK,
      textDisabledColor: COLORS.TEXT_MUTED,
      arrowColor: COLORS.PRIMARY,
      textDayFontFamily: Typography.fontFamily.Primary.Regular,
      textMonthFontFamily: Typography.fontFamily.Primary.SemiBold,
      textDayHeaderFontFamily: Typography.fontFamily.Primary.Medium,
      textDayFontSize: Typography.fontSizes.fs13,
      textMonthFontSize: Typography.fontSizes.fs15,
      textDayHeaderFontSize: Typography.fontSizes.fs11,
    }),
    [],
  );
  const isInvalidSelection = Boolean(
    !selectedDateString || (min && selectedDateString < min),
  );

  const handleConfirm = useCallback(() => {
    if (isInvalidSelection) return;
    const picked = fromDateString(selectedDateString);
    if (!picked) return;
    onConfirm?.(picked);
  }, [isInvalidSelection, onConfirm, selectedDateString]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.modalCard}>
          <Text style={styles.title}>
            Select {field === 'start' ? 'start' : 'end'} date
          </Text>

          <View style={styles.calendarBox}>
            <Calendar
              key={openMonth}
              initialDate={openMonth}
              markedDates={markedDates}
              dayComponent={renderCustomDay}
              renderArrow={renderCustomArrow}
              enableSwipeMonths
              hideExtraDays
              theme={calendarTheme}
              minDate={toDateString(minDate) || undefined}
            />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelText}>
                {t(i18nKeys.BUTTONS.CANCEL)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirm}
              disabled={isInvalidSelection}
              style={[
                styles.confirmButton,
                !selectedDateString && styles.confirmDisabled,
              ]}
            >
              <Text style={styles.confirmText}>
                {t(i18nKeys.BUTTONS.SET_DATE)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CalendarModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(24),
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  modalCard: {
    width: '100%',
    maxWidth: METRICS.s(380),
    paddingHorizontal: METRICS.ms(18),
    paddingTop: METRICS.ms(20),
    paddingBottom: METRICS.ms(16),
    borderRadius: METRICS.ms(18),
    backgroundColor: COLORS.WHITE,
  },
  title: {
    marginBottom: METRICS.ms(8),
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  arrowButton: {
    width: METRICS.s(38),
    height: METRICS.s(38),
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    color: COLORS.PRIMARY,
    fontSize: METRICS.ms(28),
    lineHeight: METRICS.ms(32),
  },
  calendarBox: {
    minHeight: METRICS.s(400),
  },
  dayCell: {
    width: METRICS.s(38),
    height: METRICS.s(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: METRICS.s(34),
    height: METRICS.s(34),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: METRICS.s(17),
  },
  selectedDayCircle: {
    backgroundColor: COLORS.PRIMARY,
    borderRadius: METRICS.s(17),
  },
  dayText: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
  },
  disabledDayText: {
    opacity: 0.35,
  },
  selectedDayText: {
    color: COLORS.WHITE,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: METRICS.ms(16),
  },
  cancelButton: {
    minWidth: METRICS.s(76),
    minHeight: METRICS.s(42),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: METRICS.ms(10),
  },
  cancelText: {
    color: COLORS.TEXT_MUTED,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textTransform: 'capitalize',
  },
  confirmButton: {
    minWidth: METRICS.s(92),
    minHeight: METRICS.s(42),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(14),
    borderRadius: METRICS.ms(12),
    backgroundColor: COLORS.PRIMARY,
  },
  confirmDisabled: {
    opacity: 0.45,
  },
  confirmText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
