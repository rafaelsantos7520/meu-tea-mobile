import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme/tokens';

export interface ChipOption<T extends string | number> {
  label: string;
  value: T;
}

interface ChipSelectorProps<T extends string | number> {
  options: readonly ChipOption<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
  pill?: boolean;
}

export function ChipSelector<T extends string | number>({
  options,
  selected,
  onSelect,
  pill = false,
}: ChipSelectorProps<T>) {
  return (
    <View style={styles.wrap}>
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <Pressable
            key={String(opt.value)}
            onPress={() => onSelect(opt.value)}
            style={[
              styles.chip,
              pill ? styles.pill : null,
              active ? styles.chipActive : styles.chipIdle,
            ]}
          >
            <Text style={[styles.label, active ? styles.labelActive : styles.labelIdle]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipIdle: {
    backgroundColor: colors.surfaceLow,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  labelActive: {
    color: colors.onPrimary,
  },
  labelIdle: {
    color: colors.onSurface,
  },
});
