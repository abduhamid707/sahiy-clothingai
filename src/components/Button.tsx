// src/components/Button.tsx

import React from 'react';
import { Pressable, Text, StyleSheet, GestureResponderEvent } from 'react-native';
import { theme } from '../theme/designTokens';

type ButtonProps = {
  title: string;
  onPress: (event: GestureResponderEvent) => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
};

export const Button: React.FC<ButtonProps> = ({title, onPress, variant = 'primary', disabled}) => {
  const styles = getStyles(variant, disabled);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [styles.container, pressed && styles.pressed]}
    >
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
};

const getStyles = (variant: ButtonProps['variant'], disabled?: boolean) => {
  const base = {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.5 : 1,
  } as any;

  const variants = {
    primary: {
      backgroundColor: theme.colors.primary,
    },
    secondary: {
      backgroundColor: theme.colors.accent,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
  };

  const textColors = {
    primary: theme.colors.textPrimary,
    secondary: theme.colors.textPrimary,
    ghost: theme.colors.primary,
  };

  return StyleSheet.create({
    container: {
      ...base,
      ...variants[variant!],
    },
    pressed: {
      transform: [{scale: 0.97}],
    },
    text: {
      color: textColors[variant!],
      fontFamily: theme.typography.fontFamily,
      fontWeight: '600',
      fontSize: 16,
    },
  });
};
