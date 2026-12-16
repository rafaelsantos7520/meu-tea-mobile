import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme/tokens';

interface AppInputProps extends TextInputProps {
  label?: string;
  leftIcon?: React.ComponentProps<typeof MaterialIcons>['name'];
  rightSuffix?: string;
  isPassword?: boolean;
  error?: string | null;
  containerStyle?: ViewStyle;
}

export function AppInput({
  label,
  leftIcon,
  rightSuffix,
  isPassword = false,
  error,
  containerStyle,
  style,
  multiline,
  ...rest
}: AppInputProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          multiline ? styles.multilineBox : null,
          error ? styles.inputError : null,
        ]}
      >
        {leftIcon ? (
          <MaterialIcons
            name={leftIcon}
            size={20}
            color={colors.onSurfaceVariant}
            style={styles.leftIcon}
          />
        ) : null}

        <TextInput
          placeholderTextColor={`${colors.onSurfaceVariant}99`}
          secureTextEntry={isPassword ? hidden : false}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline ? styles.multilineInput : null, style]}
          {...rest}
        />

        {rightSuffix ? <Text style={styles.suffix}>{rightSuffix}</Text> : null}

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            style={styles.eyeButton}
          >
            <MaterialIcons
              name={hidden ? 'visibility' : 'visibility-off'}
              size={20}
              color={colors.onSurfaceVariant}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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
  inputBox: {
    minHeight: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceLow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  multilineBox: {
    minHeight: 112,
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.error,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 16,
    color: colors.onSurface,
    paddingVertical: spacing.sm,
  },
  multilineInput: {
    minHeight: 88,
  },
  suffix: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.onSurfaceVariant,
    marginLeft: spacing.sm,
  },
  eyeButton: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  errorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.error,
  },
});
