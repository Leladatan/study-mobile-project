import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { transportService } from '../shared/api/transportService';
import {
  radius,
  spacing,
  tabBarSpace,
  useThemeStyles,
  type AppTheme,
} from '../theme';

const VERSION = '0.8.0';

export function AboutScreen() {
  const insets = useSafeAreaInsets();
  const styles = useThemeStyles(createStyles);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}>
      <View>
        <Text style={styles.brand}>WorldDex</Text>
        <Text style={styles.tagline}>Справочник стран мира, версия {VERSION}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Откуда данные</Text>
        <Text style={styles.text}>
          Список стран, столицы, регионы, уровни дохода и население приходят из World Bank
          Indicators API. Ключ не нужен, лицензия данных — CC BY-4.0.
        </Text>
        <Row label="Источник" value={transportService.baseUrl} />
        <Row label="Таймаут запроса" value={`${transportService.timeoutMs / 1000} с`} />
        <Row label="Флаги" value="flagcdn.com" />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Как искать</Text>
        <Text style={styles.text}>
          Страницы и фильтр по региону обрабатывает сервер. Поиска по названию у API нет, поэтому
          он идёт по загруженным записям. Когда загружены не все страницы, каталог пишет об этом
          и предлагает догрузить справочник целиком.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Как пользоваться</Text>
        <Text style={styles.text}>
          Нажатие на карточку открывает страну. Звёздочка добавляет страну в избранное на каталоге,
          карточке и вкладке «Избранное». В избранном свайп открывает кнопку «Убрать из избранного»;
          та же команда доступна обычной кнопкой без жеста.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Избранное и звук</Text>
        <Text style={styles.text}>
          Избранное хранится только в памяти текущего запуска и сбрасывается после перезапуска.
          Короткий звук играет только после подтверждённого добавления в избранное; переключатель
          и проверка звука находятся в «Настройках».
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Тема и доступность</Text>
        <Text style={styles.text}>
          Интерфейс следует системной светлой или тёмной теме. При включённом ограничении движения
          декоративные анимации отключаются, а действия остаются доступными с клавиатуры,
          скринридера и без свайпа.
        </Text>
      </View>

      <Text style={styles.footer}>
        Учебный проект по дисциплине «Разработка мобильных приложений». Институт бизнеса
        и дизайна, 5 семестр.
      </Text>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles);

  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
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
    brand: {
      fontSize: 32,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.6,
      fontFamily,
    },
    tagline: {
      fontSize: 15,
      color: colors.textMuted,
      fontFamily,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      fontFamily,
    },
    text: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      fontFamily,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: spacing.sm,
    },
    rowLabel: {
      fontSize: 13,
      color: colors.textMuted,
      fontFamily,
    },
    rowValue: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'right',
      fontFamily,
    },
    footer: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.textFaint,
      textAlign: 'center',
      fontFamily,
    },
  });
}
