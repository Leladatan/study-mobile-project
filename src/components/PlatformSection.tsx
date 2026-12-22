import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useCardPlatform, type PlatformAction } from '../hooks/useCardPlatform';
import { photoExists, photoUri } from '../features/platform/services/photoService';
import { radius, spacing, useThemeStyles, type AppTheme } from '../theme';

type PlatformSectionProps = {
  cardId: string;
  cardTitle: string;
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}, ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function formatCoordinate(value: number): string {
  return value.toFixed(5);
}

function formatAccuracy(value: number | null): string {
  return value === null ? 'нет данных' : `${Math.round(value)} м`;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled = false,
  primary = false,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const styles = useThemeStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: disabled }}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        danger && styles.buttonDanger,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}>
      <Text
        style={[
          styles.buttonText,
          primary && styles.buttonTextPrimary,
          danger && styles.buttonTextDanger,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

function busyLabel(busy: PlatformAction | null, action: PlatformAction, label: string): string {
  return busy === action ? 'Подождите…' : label;
}

export function PlatformSection({ cardId, cardTitle }: PlatformSectionProps) {
  const styles = useThemeStyles(createStyles);
  const {
    data,
    status,
    busy,
    failure,
    permissions,
    takePhoto,
    pickPhoto,
    removePhoto,
    addLocation,
    removeLocation,
    toggleReminder,
    share,
    resetCorrupted,
    reload,
    openSettings,
  } = useCardPlatform(cardId, cardTitle);

  const [failedPath, setFailedPath] = useState<string | null>(null);
  const photo = data?.photo;
  const photoPath = photo?.path;
  const imageFailed = photoPath !== undefined && failedPath === photoPath;

  const imageUri = useMemo(
    () => (photoPath === undefined ? null : photoUri(photoPath)),
    [photoPath],
  );

  const disabled = busy !== null;
  const blocked = (['camera', 'location', 'notifications'] as const).some(
    (kind) => permissions[kind]?.state === 'blocked',
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Фото и геометка</Text>

      {status === 'loading' ? <Text style={styles.muted}>Загружаем данные карточки…</Text> : null}

      {status === 'corrupted' ? (
        <View style={styles.notice}>
          <Text style={styles.errorText}>{failure?.message ?? 'Запись повреждена.'}</Text>
          <ActionButton
            label="Сбросить повреждённую запись"
            onPress={resetCorrupted}
            disabled={disabled}
          />
        </View>
      ) : null}

      {status === 'error' ? (
        <View style={styles.notice}>
          <Text style={styles.errorText}>
            {failure?.message ?? 'Не удалось прочитать данные карточки.'}
          </Text>
          <ActionButton label="Повторить" onPress={reload} disabled={disabled} />
        </View>
      ) : null}

      {status === 'ready' && data !== null ? (
        <>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Фото</Text>

            {photo !== undefined ? (
              imageUri !== null && !imageFailed && photoExists(photo.path) ? (
                <Image
                  source={{ uri: imageUri }}
                  style={styles.photo}
                  resizeMode="cover"
                  onError={() => setFailedPath(photo.path)}
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <View style={[styles.photo, styles.photoPlaceholder]}>
                  <Text style={styles.muted}>Файл фото не найден</Text>
                </View>
              )
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]}>
                <Text style={styles.muted}>Фото не добавлено</Text>
              </View>
            )}

            <View style={styles.actions}>
              <ActionButton
                label={busyLabel(busy, 'photo', 'Сделать фото')}
                onPress={takePhoto}
                disabled={disabled}
                primary
              />
              <ActionButton
                label="Выбрать фото"
                onPress={pickPhoto}
                disabled={disabled}
              />
              {photo !== undefined ? (
                <ActionButton
                  label="Удалить фото"
                  onPress={removePhoto}
                  disabled={disabled}
                  danger
                />
              ) : null}
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.block}>
            <Text style={styles.blockTitle}>Геометка</Text>

            {data.location !== undefined ? (
              <>
                <MetaRow label="Широта" value={formatCoordinate(data.location.latitude)} />
                <MetaRow label="Долгота" value={formatCoordinate(data.location.longitude)} />
                <MetaRow
                  label="Точность"
                  value={formatAccuracy(data.location.accuracy)}
                />
                <MetaRow
                  label="Определена"
                  value={formatDateTime(data.location.timestamp)}
                />
              </>
            ) : (
              <Text style={styles.muted}>Геометка не добавлена.</Text>
            )}

            <View style={styles.actions}>
              <ActionButton
                label={busyLabel(
                  busy,
                  'location',
                  data.location === undefined ? 'Добавить геометку' : 'Обновить геометку',
                )}
                onPress={addLocation}
                disabled={disabled}
                primary={data.location === undefined}
              />
              {data.location !== undefined ? (
                <ActionButton
                  label="Удалить геометку"
                  onPress={removeLocation}
                  disabled={disabled}
                  danger
                />
              ) : null}
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.block}>
            <Text style={styles.blockTitle}>Напоминание</Text>

            {data.reminder !== undefined ? (
              <Text style={styles.value}>
                Запланировано на {formatDateTime(data.reminder.triggerAt)}.
              </Text>
            ) : (
              <Text style={styles.muted}>Напоминание не задано.</Text>
            )}

            {permissions.notifications?.state === 'limited' ? (
              <Text style={styles.muted}>
                Уведомления разрешены в ограниченном режиме.
              </Text>
            ) : null}

            <View style={styles.actions}>
              <ActionButton
                label={busyLabel(
                  busy,
                  'reminder',
                  data.reminder === undefined
                    ? 'Напомнить через 30 секунд'
                    : 'Отменить напоминание',
                )}
                onPress={toggleReminder}
                disabled={disabled}
                primary={data.reminder === undefined}
                danger={data.reminder !== undefined}
              />
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.block}>
            <ActionButton
              label={busyLabel(busy, 'share', 'Поделиться')}
              onPress={share}
              disabled={disabled}
            />
            <Text style={styles.muted}>
              Откроется системное меню с названием карточки и ссылкой на неё.
            </Text>
          </View>

          {failure !== null && status === 'ready' ? (
            <Text style={styles.errorText}>{failure.message}</Text>
          ) : null}

          {blocked || (failure?.settings ?? false) ? (
            <View style={styles.notice}>
              <Text style={styles.muted}>
                Часть доступов отключена в системе. Их можно включить в настройках.
              </Text>
              <ActionButton label="Открыть настройки" onPress={openSettings} />
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function createStyles(theme: AppTheme) {
  const { colors, fontFamily } = theme;

  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      fontFamily,
    },
    block: {
      gap: spacing.sm,
    },
    blockTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
      fontFamily,
    },
    muted: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      fontFamily,
    },
    value: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
      fontFamily,
    },
    photo: {
      width: '100%',
      height: 220,
      borderRadius: radius.md,
      backgroundColor: colors.placeholder,
    },
    photoPlaceholder: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing.sm,
    },
    separator: {
      height: 1,
      backgroundColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: spacing.md,
    },
    rowLabel: {
      fontSize: 13,
      color: colors.textMuted,
      fontFamily,
    },
    rowValue: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'right',
      fontFamily,
    },
    button: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      minHeight: 40,
      justifyContent: 'center',
    },
    buttonPrimary: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    buttonDanger: {
      borderColor: colors.dangerBorder,
    },
    buttonDisabled: {
      opacity: 0.55,
    },
    buttonPressed: {
      opacity: 0.65,
    },
    buttonText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.accent,
      textAlign: 'center',
      fontFamily,
    },
    buttonTextPrimary: {
      color: colors.onAccent,
    },
    buttonTextDanger: {
      color: colors.danger,
    },
    notice: {
      gap: spacing.sm,
      backgroundColor: colors.dangerSoft,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      padding: spacing.md,
    },
    errorText: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.danger,
      fontFamily,
    },
  });
}
