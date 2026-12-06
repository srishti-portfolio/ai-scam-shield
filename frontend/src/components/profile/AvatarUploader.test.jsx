import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client.js';
import { profileApi } from '../../api/services.js';
import { TEST_USER, createAuthValue, renderWithProviders } from '../../test/helpers.jsx';
import { FileValidationError, prepareAvatar } from '../../utils/files.js';
import { AvatarUploader } from './AvatarUploader.jsx';

vi.mock('../../api/services.js', () => ({ profileApi: { update: vi.fn() } }));
vi.mock('../../utils/files.js', async (importOriginal) => ({
  ...(await importOriginal()),
  prepareAvatar: vi.fn(),
}));

const PHOTO = 'data:image/jpeg;base64,AAAA';
const photoFile = () => new File(['x'], 'me.png', { type: 'image/png' });

function renderUploader(user = TEST_USER) {
  return renderWithProviders(<AvatarUploader />, { auth: createAuthValue({ user }) });
}

beforeEach(() => {
  vi.mocked(profileApi.update).mockReset();
  vi.mocked(prepareAvatar).mockReset();
});

describe('AvatarUploader', () => {
  it('offers to add a photo when there is none', () => {
    renderUploader();
    expect(screen.getByLabelText('Add photo')).toHaveAttribute(
      'accept',
      'image/jpeg,image/png,image/webp',
    );
    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument();
  });

  it('resizes and saves a chosen photo', async () => {
    prepareAvatar.mockResolvedValue(PHOTO);
    profileApi.update.mockResolvedValue({ user: { ...TEST_USER, avatar: PHOTO } });
    const { auth } = renderUploader();

    await userEvent.upload(screen.getByLabelText('Add photo'), photoFile());

    expect(await screen.findByRole('status')).toHaveTextContent('Profile photo updated.');
    expect(profileApi.update).toHaveBeenCalledWith({ avatar: PHOTO });
    expect(auth.updateUser).toHaveBeenCalledWith({ ...TEST_USER, avatar: PHOTO });
  });

  it('explains why a photo was refused', async () => {
    prepareAvatar.mockRejectedValue(new FileValidationError('Choose a JPEG, PNG or WebP image.'));
    renderUploader();

    await userEvent.upload(screen.getByLabelText('Add photo'), photoFile());
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a JPEG, PNG or WebP');
    expect(profileApi.update).not.toHaveBeenCalled();
  });

  it('removes the current photo', async () => {
    profileApi.update.mockResolvedValue({ user: TEST_USER });
    renderUploader({ ...TEST_USER, avatar: PHOTO });
    expect(screen.getByLabelText('Change photo')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(profileApi.update).toHaveBeenCalledWith({ avatar: null });
    expect(await screen.findByRole('status')).toHaveTextContent('Profile photo removed.');
  });

  it('shows server errors', async () => {
    profileApi.update.mockRejectedValue(new ApiError(413, 'Photo too large.'));
    renderUploader({ ...TEST_USER, avatar: PHOTO });

    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Photo too large.');
  });

  it('ignores a cancelled file picker', () => {
    renderUploader();
    fireEvent.change(screen.getByLabelText('Add photo'), { target: { files: [] } });
    expect(prepareAvatar).not.toHaveBeenCalled();
  });
});
