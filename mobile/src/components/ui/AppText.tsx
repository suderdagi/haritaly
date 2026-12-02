import React from 'react';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { colors, type, TypeVariant } from '@/src/theme';
import { language, toUpper } from '@/src/i18n';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'accent' | 'social' | 'danger' | 'favorite';

const toneColor: Record<Tone, string> = {
  primary: colors.text,
  secondary: colors.textSecondary,
  tertiary: colors.textTertiary,
  inverse: colors.textInverse,
  accent: colors.accent,
  social: colors.social,
  danger: colors.danger,
  favorite: colors.favorite,
};

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  align?: 'left' | 'center' | 'right';
}

/** Every piece of text in the app goes through this, so the type scale stays consistent. */
export function AppText({ variant = 'body', tone = 'primary', align, style, children, ...rest }: AppTextProps) {
  // The system uppercases with English rules (i → I). Turkish needs i → İ, so its text is uppercased here.
  const variantStyle: TextStyle = type[variant];
  const upper = language === 'tr' && variantStyle.textTransform === 'uppercase';
  return (
    <Text
      {...rest}
      style={[variantStyle, { color: toneColor[tone] }, align && { textAlign: align }, styles.base, style, upper && styles.asWritten]}
    >
      {upper ? React.Children.map(children, (child) => (typeof child === 'string' ? toUpper(child) : child)) : children}
    </Text>
  );
}

const styles = StyleSheet.create({
  // Keeps Android from adding extra space above and below the text
  base: { includeFontPadding: false },
  asWritten: { textTransform: 'none' },
});
