import { describe, expect, it } from 'vitest';
import { LIMITS } from '../constants.js';
import { isValidAvatarDataUrl } from './avatar.js';

const toDataUrl = (mime, bytes) => `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const WEBP = [...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP')];

describe('isValidAvatarDataUrl', () => {
  it.each([
    ['image/jpeg', JPEG],
    ['image/png', PNG],
    ['image/webp', WEBP],
  ])('accepts a real %s image', (mime, bytes) => {
    expect(isValidAvatarDataUrl(toDataUrl(mime, bytes))).toBe(true);
  });

  it('rejects a file whose content does not match its type', () => {
    expect(isValidAvatarDataUrl(toDataUrl('image/png', JPEG))).toBe(false);
  });

  it('rejects other formats such as SVG, which can contain scripts', () => {
    expect(isValidAvatarDataUrl(toDataUrl('image/svg+xml', Buffer.from('<svg/>')))).toBe(false);
  });

  it('rejects images over the size limit', () => {
    const large = [...JPEG, ...new Array(LIMITS.avatarMaxBytes).fill(0)];
    expect(isValidAvatarDataUrl(toDataUrl('image/jpeg', large))).toBe(false);
  });

  it('rejects malformed data URLs', () => {
    expect(isValidAvatarDataUrl('https://example.com/me.jpg')).toBe(false);
    expect(isValidAvatarDataUrl('data:image/jpeg;base64,')).toBe(false);
    expect(isValidAvatarDataUrl('data:image/jpeg;base64,@@@')).toBe(false);
  });
});
