import { useReducedMotion } from 'react-native-reanimated';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setSoundEnabledCommand } from '../features/settings/model/settingsCommands';
import { testSoundRequested } from '../features/settings/model/settingsSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  radius,
  spacing,
  tabBarSpace,
  typography,
  useAppTheme,
  useThemeStyles,
  type AppTheme,
} from '../theme';

export function SettingsScreen() {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const theme = useAppTheme();
  const { soundEnabled, hydrated, loadError, saveError } = useAppSelector(
    (state) => state.settings,
  );
  const styles = useThemeStyles(createStyles);

  const toggleSound = (value: boolean) => {
    void dispatch(setSoundEnabledCommand(value));
  };

  const testSound = () => {
    dispatch(testSoundRequested());
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg },
      ]}>
      <View>
        <Text style={styles.title}>Настройки</Text>
        <Text style={styles.subtitle}>Звук и доступность</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Звуковые эффекты</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.label}>Звуковые эффекты</Text>
            <Text style={styles.hint}>
              Короткий сигнал после подтверждённого добавления в избранное.
            </Text>
          </View>
          <Switch
            value={soundEnabled}
            onValueChange={toggleSound}
            disabled={!hydrated}
            accessibilityLabel="Звуковые эффекты"
            accessibilityState={{ checked: soundEnabled, disabled: !hydrated }}
            trackColor={{
              false: theme.colors.border,
              true: theme.colors.accent,
            }}
            thumbColor={theme.colors.surface}
          />
        </View>

        <Text style={styles.status} accessibilityLiveRegion="polite">
          {!hydrated
            ? 'Загружаем настройки…'
            : soundEnabled
              ? 'Звук включён. Сработает только после успеха.'
              : 'Звук выключен. Начальное значение безопасно.'}
        </Text>

        {!hydrated ? <ActivityIndicator /> : null}

        <Pressable
          onPress={testSound}
          disabled={!hydrated}
          accessibilityRole="button"
          accessibilityState={{ disabled: !hydrated }}
          accessibilityLabel="Проверить звук"
          style={({ pressed }) => [
            styles.button,
            (!hydrated || pressed) && styles.buttonDimmed,
          ]}>
          <Text style={styles.buttonText}>Проверить звук</Text>
        </Pressable>

        <Text style={styles.hint}>
          Кнопка проверки воспроизводит сигнал явно и не зависит от переключателя.
        </Text>

        {loadError !== null ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{loadError}</Text>
          </View>
        ) : null}

        {saveError !== null ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{saveError}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Движение и доступность</Text>
        <Text style={styles.status}>
          Системное ограничение движения:{' '}
          {reducedMotion ? 'включено' : 'выключено'}.
        </Text>
        <Text style={styles.hint}>
          Свайп открывает кнопку «Убрать из избранного». Ту же команду можно выполнить
          обычной кнопкой под строкой без жеста. При включённом ограничении движения
          декоративные анимации отключаются, а управление остаётся доступным.
        </Text>
      </View>

      <Text style={styles.footer}>
        Настройка хранится отдельно: ключ rmp-settings:v1, JSON с версией 1.
        Повреждённая запись сбрасывает звук в выключенное состояние.
      </Text>
    </ScrollView>
  );
}

function createStyles(theme: AppTheme) {
  const { colors, fontFamily } = theme;

  return StyleSheet.create({
    content: {
      padding: spacing.lg,
      paddingBottom: tabBarSpace,
      gap: spacing.lg,
    },
    title: {
      fontSize: typography.sizes.xxl,
      fontWeight: typography.weights.bold,
      color: colors.text,
      fontFamily,
    },
    subtitle: {
      fontSize: typography.sizes.md,
      color: colors.textMuted,
      fontFamily,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    cardTitle: {
      fontSize: typography.sizes.lg,
      fontWeight: typography.weights.bold,
      color: colors.text,
      fontFamily,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    switchText: {
      flex: 1,
      gap: spacing.xs,
    },
    label: {
      fontSize: typography.sizes.base,
      fontWeight: typography.weights.medium,
      color: colors.text,
      fontFamily,
    },
    hint: {
      fontSize: typography.sizes.md,
      lineHeight: 18,
      color: colors.textMuted,
      fontFamily,
    },
    status: {
      fontSize: typography.sizes.base,
      lineHeight: 20,
      color: colors.text,
      fontFamily,
    },
    button: {
      alignSelf: 'flex-start',
      backgroundColor: colors.accent,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    buttonDimmed: {
      opacity: 0.55,
    },
    buttonText: {
      color: colors.onAccent,
      fontWeight: typography.weights.medium,
      fontSize: typography.sizes.base,
      fontFamily,
    },
    errorBox: {
      backgroundColor: colors.dangerSoft,
      borderColor: colors.dangerBorder,
      borderWidth: 1,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    errorText: {
      color: colors.danger,
      fontSize: typography.sizes.md,
      lineHeight: 18,
      fontFamily,
    },
    footer: {
      fontSize: typography.sizes.sm,
      lineHeight: 18,
      color: colors.textFaint,
      textAlign: 'center',
      fontFamily,
    },
  });
}
