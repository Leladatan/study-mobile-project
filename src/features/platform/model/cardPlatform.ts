export const CARD_PLATFORM_VERSION = 1 as const;

export type CardPhotoMeta = {
  path: string;
  width: number;
  height: number;
  savedAt: number;
  mimeType?: string;
};

export type CardLocationMeta = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
};

export type CardReminderMeta = {
  notificationId: string;
  triggerAt: number;
};

export type CardPlatformData = {
  version: typeof CARD_PLATFORM_VERSION;
  cardId: string;
  photo?: CardPhotoMeta;
  location?: CardLocationMeta;
  reminder?: CardReminderMeta;
};

export type CardPlatformRead =
  | { status: 'empty'; data: null; message: null }
  | { status: 'ok'; data: CardPlatformData; message: null }
  | { status: 'corrupted'; data: null; message: string };

export function cardPlatformKey(cardId: string): string {
  return `card-platform:v1:${cardId}`;
}

export function createEmptyCardPlatform(cardId: string): CardPlatformData {
  return { version: CARD_PLATFORM_VERSION, cardId };
}

export function withoutPhoto(data: CardPlatformData): CardPlatformData {
  const next = createEmptyCardPlatform(data.cardId);
  if (data.location !== undefined) next.location = data.location;
  if (data.reminder !== undefined) next.reminder = data.reminder;
  return next;
}

export function withoutLocation(data: CardPlatformData): CardPlatformData {
  const next = createEmptyCardPlatform(data.cardId);
  if (data.photo !== undefined) next.photo = data.photo;
  if (data.reminder !== undefined) next.reminder = data.reminder;
  return next;
}

export function withoutReminder(data: CardPlatformData): CardPlatformData {
  const next = createEmptyCardPlatform(data.cardId);
  if (data.photo !== undefined) next.photo = data.photo;
  if (data.location !== undefined) next.location = data.location;
  return next;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function corrupted(message: string): CardPlatformRead {
  return { status: 'corrupted', data: null, message };
}

function parsePhoto(value: unknown): CardPhotoMeta | null {
  if (!isRecord(value)) return null;
  if (typeof value.path !== 'string' || value.path.length === 0) return null;
  if (!isFiniteNumber(value.width) || value.width < 0) return null;
  if (!isFiniteNumber(value.height) || value.height < 0) return null;
  if (!isFiniteNumber(value.savedAt) || value.savedAt <= 0) return null;

  const photo: CardPhotoMeta = {
    path: value.path,
    width: value.width,
    height: value.height,
    savedAt: value.savedAt,
  };

  if (typeof value.mimeType === 'string' && value.mimeType.length > 0) {
    photo.mimeType = value.mimeType;
  }

  return photo;
}

function parseLocation(value: unknown): CardLocationMeta | null {
  if (!isRecord(value)) return null;
  if (!isFiniteNumber(value.latitude) || value.latitude < -90 || value.latitude > 90) {
    return null;
  }
  if (!isFiniteNumber(value.longitude) || value.longitude < -180 || value.longitude > 180) {
    return null;
  }
  if (!isFiniteNumber(value.timestamp) || value.timestamp <= 0) return null;

  let accuracy: number | null = null;
  if (value.accuracy !== undefined && value.accuracy !== null) {
    if (!isFiniteNumber(value.accuracy) || value.accuracy < 0) return null;
    accuracy = value.accuracy;
  }

  return {
    latitude: value.latitude,
    longitude: value.longitude,
    accuracy,
    timestamp: value.timestamp,
  };
}

function parseReminder(value: unknown): CardReminderMeta | null {
  if (!isRecord(value)) return null;
  if (typeof value.notificationId !== 'string' || value.notificationId.length === 0) {
    return null;
  }
  if (!isFiniteNumber(value.triggerAt) || value.triggerAt <= 0) return null;

  return {
    notificationId: value.notificationId,
    triggerAt: value.triggerAt,
  };
}

export function parseCardPlatform(
  raw: string | null,
  expectedCardId: string,
): CardPlatformRead {
  if (raw === null) {
    return { status: 'empty', data: null, message: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return corrupted('Запись не является корректным JSON.');
  }

  if (!isRecord(parsed)) {
    return corrupted('Запись имеет неверный формат.');
  }

  if (parsed.version !== CARD_PLATFORM_VERSION) {
    return corrupted('Неизвестная версия записи.');
  }

  if (typeof parsed.cardId !== 'string' || parsed.cardId !== expectedCardId) {
    return corrupted('Запись относится к другой карточке.');
  }

  const data = createEmptyCardPlatform(expectedCardId);

  if (parsed.photo !== undefined && parsed.photo !== null) {
    const photo = parsePhoto(parsed.photo);
    if (photo === null) return corrupted('Повреждены данные фото.');
    data.photo = photo;
  }

  if (parsed.location !== undefined && parsed.location !== null) {
    const location = parseLocation(parsed.location);
    if (location === null) return corrupted('Повреждены данные геометки.');
    data.location = location;
  }

  if (parsed.reminder !== undefined && parsed.reminder !== null) {
    const reminder = parseReminder(parsed.reminder);
    if (reminder === null) return corrupted('Повреждены данные напоминания.');
    data.reminder = reminder;
  }

  return { status: 'ok', data, message: null };
}
