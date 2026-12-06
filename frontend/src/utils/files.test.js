import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../constants.js';
import { FileValidationError, PHOTO_TYPES, prepareAvatar, readTextFile } from './files.js';

function fakeFile({ size, type = 'text/plain', text = '' }) {
  return { size, type, text: vi.fn().mockResolvedValue(text) };
}

describe('readTextFile', () => {
  it('returns the text of a small file', async () => {
    await expect(readTextFile(fakeFile({ size: 10, text: 'hello' }))).resolves.toBe('hello');
  });

  it('rejects files over the size limit', async () => {
    await expect(readTextFile(fakeFile({ size: LIMITS.textFileMaxBytes + 1 }))).rejects.toThrow(
      FileValidationError,
    );
  });
});

describe('prepareAvatar', () => {
  it('only accepts JPEG, PNG and WebP', async () => {
    expect(PHOTO_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    await expect(prepareAvatar(fakeFile({ size: 10, type: 'image/gif' }))).rejects.toThrow(
      'Choose a JPEG, PNG or WebP image.',
    );
  });

  it('rejects photos over 5 MB', async () => {
    const file = fakeFile({ size: LIMITS.photoSourceMaxBytes + 1, type: 'image/png' });
    await expect(prepareAvatar(file)).rejects.toThrow('under 5 MB');
  });

  it('crops the centre square and returns a 256px JPEG data URL', async () => {
    const close = vi.fn();
    const bitmap = { width: 400, height: 200, close };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage });
    const toDataURL = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/jpeg;base64,AAAA');

    const result = await prepareAvatar(fakeFile({ size: 1000, type: 'image/png' }));

    expect(result).toBe('data:image/jpeg;base64,AAAA');
    expect(drawImage).toHaveBeenCalledWith(bitmap, 100, 0, 200, 200, 0, 0, 256, 256);
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.85);
    expect(close).toHaveBeenCalled();
  });
});
