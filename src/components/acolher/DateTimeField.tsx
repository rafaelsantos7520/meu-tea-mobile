import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { formatBrDate, parseIsoDate, toIsoDate } from '@/utils/date';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';

interface DateTimeFieldProps {
  label: string;
  mode: 'date' | 'time';
  value: string; // YYYY-MM-DD or HH:MM
  onChange: (nextValue: string) => void;
  leftIcon?: React.ComponentProps<typeof MaterialIcons>['name'];
}

function parseTimeToDate(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 12, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

function formatDateToTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function DateTimeField({
  label,
  mode,
  value,
  onChange,
  leftIcon,
}: DateTimeFieldProps) {
  const [open, setOpen] = useState(false);

  const dateObj = useMemo(
    () => (mode === 'time' ? parseTimeToDate(value) : parseIsoDate(value || toIsoDate(new Date()))),
    [mode, value]
  );

  const [draftDate, setDraftDate] = useState<Date>(dateObj);

  if (Platform.OS === 'web') {
    return (
      <AppInput
        label={label}
        leftIcon={leftIcon ?? (mode === 'time' ? 'schedule' : 'calendar-today')}
        value={value}
        onChangeText={onChange}
        placeholder={mode === 'time' ? '14:30' : '2026-12-18'}
      />
    );
  }

  const handleOpen = () => {
    Keyboard.dismiss();
    setDraftDate(dateObj);
    setOpen(true);
  };

  const handleNativeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setOpen(false);
      if (event.type === 'set' && selected) {
        onChange(mode === 'time' ? formatDateToTime(selected) : toIsoDate(selected));
      }
      return;
    }

    if (selected) {
      setDraftDate(selected);
    }
  };

  const handleConfirmIos = () => {
    onChange(mode === 'time' ? formatDateToTime(draftDate) : toIsoDate(draftDate));
    setOpen(false);
  };

  const displayText =
    mode === 'time'
      ? value || 'Selecionar horário'
      : value
        ? formatBrDate(value)
        : 'Selecionar data';

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={handleOpen} style={styles.fieldBox}>
        <MaterialIcons
          name={leftIcon ?? (mode === 'time' ? 'schedule' : 'calendar-today')}
          size={20}
          color={colors.onSurfaceVariant}
        />
        <Text style={styles.valueText}>{displayText}</Text>
        <MaterialIcons name="expand-more" size={20} color={colors.onSurfaceVariant} />
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={dateObj}
          mode={mode}
          is24Hour
          display="default"
          onChange={handleNativeChange}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal
          visible={open}
          transparent
          animationType="slide"
          onRequestClose={() => setOpen(false)}
        >
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{label}</Text>
                <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                  <MaterialIcons name="close" size={24} color={colors.onSurface} />
                </Pressable>
              </View>

              <DateTimePicker
                value={draftDate}
                mode={mode}
                locale="pt-BR"
                display="spinner"
                themeVariant="light"
                textColor={colors.onSurface}
                onChange={handleNativeChange}
                style={styles.iosPicker}
              />

              <AppButton title="Confirmar" onPress={handleConfirmIos} />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  fieldBox: {
    minHeight: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceLow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  valueText: {
    flex: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 16,
    color: colors.onSurface,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceLowest,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.pageMargin,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  iosPicker: {
    height: 216,
    width: '100%',
  },
});
