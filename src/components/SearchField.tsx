import { memo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { radius, spacing, useAppTheme, useThemeStyles, type AppTheme } from '../theme';

export type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

function SearchFieldView({ value, onChange, placeholder }: SearchFieldProps) {
  const theme = useAppTheme();
  const styles = useThemeStyles(createStyles);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.icon}>⌕</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? 'Страна или столица'}
        placeholderTextColor={theme.colors.textFaint}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel="Поиск по каталогу"
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChange('')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Очистить поиск"
          style={styles.clear}>
          <Text style={styles.clearIcon}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export const SearchField = memo(SearchFieldView);

function createStyles(theme: AppTheme) {
  const { colors, fontFamily } = theme;

  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      height: 46,
      gap: spacing.sm,
    },
    icon: {
      fontSize: 18,
      color: colors.textFaint,
    },
    input: {
      flex: 1,
      fontSize: 15,
      color: colors.text,
      paddingVertical: 0,
      fontFamily,
    },
    clear: {
      width: 22,
      height: 22,
      borderRadius: radius.pill,
      backgroundColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    clearIcon: {
      fontSize: 11,
      lineHeight: 13,
      color: colors.textMuted,
    },
  });
}
