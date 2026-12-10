import type { ImagePickerAsset } from 'expo-image-picker';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import type { CardPhotoMeta } from '../model/cardPlatform';
import { PlatformError } from '../model/platformError';
import { ensurePermission } from './platformPermissions';

const PHOTO_DIRECTORY = 'card-photos';
const EXTENSION = /^\.(jpe?g|png|webp|heic|heif|gif)$/i;

function ensurePhotoDirectory(): Directory {
  const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

function extensionFor(asset: ImagePickerAsset): string {
  const name = asset.fileName ?? '';
  const fromName = /\.[a-z0-9]+$/i.exec(name)?.[0] ?? '';
  if (EXTENSION.test(fromName)) return fromName.toLowerCase();

  const mime = asset.mimeType?.toLowerCase();
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/heic' || mime === 'image/heif') return '.heic';
  if (mime === 'image/gif') return '.gif';

  return '.jpg';
}

function fileNameFor(cardId: string, asset: ImagePickerAsset): string {
  const safeCardId = /^[A-Za-z0-9]{3}$/.test(cardId) ? cardId.toUpperCase() : 'card';
  const unique = Math.random().toString(36).slice(2, 10);
  return `${safeCardId}-${Date.now()}-${unique}${extensionFor(asset)}`;
}

export async function takePhoto(): Promise<ImagePickerAsset | null> {
  await ensurePermission('camera');

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    quality: 0.85,
  });

  if (result.canceled) return null;
  return result.assets[0] ?? null;
}

export async function pickPhoto(): Promise<ImagePickerAsset | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    selectionLimit: 1,
    quality: 1,
  });

  if (result.canceled) return null;
  return result.assets[0] ?? null;
}

export async function savePhoto(
  cardId: string,
  asset: ImagePickerAsset,
): Promise<CardPhotoMeta> {
  const name = fileNameFor(cardId, asset);
  const directory = ensurePhotoDirectory();
  const target = new File(directory, name);

  try {
    await new File(asset.uri).copy(target);
  } catch {
    throw new PlatformError('operation', 'Не удалось сохранить фото на устройстве.');
  }

  const photo: CardPhotoMeta = {
    path: `${PHOTO_DIRECTORY}/${name}`,
    width: asset.width,
    height: asset.height,
    savedAt: Date.now(),
  };

  if (asset.mimeType !== undefined) photo.mimeType = asset.mimeType;

  return photo;
}

export function photoUri(path: string): string | null {
  try {
    return new File(Paths.document, path).uri;
  } catch {
    return null;
  }
}

export function photoExists(path: string): boolean {
  try {
    return new File(Paths.document, path).exists;
  } catch {
    return false;
  }
}

export async function deletePhoto(path: string): Promise<void> {
  if (!path.startsWith(`${PHOTO_DIRECTORY}/`)) return;

  try {
    const file = new File(Paths.document, path);
    if (file.exists) file.delete();
  } catch {
    // Файл уже удалён или недоступен: метаданные важнее уборки.
  }
}
