import { LIMITS } from '../constants.js';

const DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

/** Leading "magic bytes" of each allowed format, so a renamed file is rejected. */
const SIGNATURES = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) =>
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
  'image/webp': (bytes) =>
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP',
};

/**
 * Checks that a profile photo is a real JPEG, PNG or WebP image sent as a
 * base64 data URL and that it fits within the size limit.
 *
 * @param {string} dataUrl
 * @returns {boolean}
 */
export function isValidAvatarDataUrl(dataUrl) {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) return false;

  const [, mimeType, base64] = match;
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length === 0 || bytes.length > LIMITS.avatarMaxBytes) return false;

  return SIGNATURES[mimeType](bytes);
}
