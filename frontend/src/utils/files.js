import { LIMITS } from '../constants.js';

export const PHOTO_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);
const AVATAR_SIZE = 256;
const AVATAR_QUALITY = 0.85;

export class FileValidationError extends Error {}

/**
 * Reads a small text file (.txt or .eml) so its content can be checked.
 *
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function readTextFile(file) {
  if (file.size > LIMITS.textFileMaxBytes) {
    throw new FileValidationError('That file is too large. Choose a text file under 100 KB.');
  }
  return file.text();
}

/**
 * Crops a photo to a square and shrinks it to 256×256 JPEG in the browser,
 * so uploads stay small and any metadata (like GPS location) is dropped.
 *
 * @param {File} file
 * @returns {Promise<string>} a data URL
 */
export async function prepareAvatar(file) {
  if (!PHOTO_TYPES.includes(file.type)) {
    throw new FileValidationError('Choose a JPEG, PNG or WebP image.');
  }
  if (file.size > LIMITS.photoSourceMaxBytes) {
    throw new FileValidationError('That image is too large. Choose one under 5 MB.');
  }

  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;

  canvas
    .getContext('2d')
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE,
    );
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', AVATAR_QUALITY);
}
