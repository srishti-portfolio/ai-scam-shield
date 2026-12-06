import { useId, useState } from 'react';
import { profileApi } from '../../api/services.js';
import { useAuth } from '../../hooks/useAuth.js';
import { prepareAvatar, PHOTO_TYPES } from '../../utils/files.js';
import { Avatar } from '../Avatar.jsx';
import { FormAlert } from '../FormAlert.jsx';
import { TrashIcon, UploadIcon } from '../icons.jsx';

/**
 * Shows the profile photo with buttons to upload a new one or remove it.
 * Photos are resized in the browser before they are sent.
 */
export function AvatarUploader() {
  const { user, updateUser } = useAuth();
  const inputId = useId();
  const [status, setStatus] = useState({ busy: false, message: null, tone: 'error' });

  async function save(avatar, successMessage) {
    setStatus({ busy: true, message: null, tone: 'error' });
    try {
      const { user: updated } = await profileApi.update({ avatar });
      updateUser(updated);
      setStatus({ busy: false, message: successMessage, tone: 'success' });
    } catch (error) {
      setStatus({ busy: false, message: error.message, tone: 'error' });
    }
  }

  async function handleFile(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      await save(await prepareAvatar(file), 'Profile photo updated.');
    } catch (error) {
      setStatus({ busy: false, message: error.message, tone: 'error' });
    }
  }

  return (
    <div className="avatar-uploader">
      <Avatar name={user.name} src={user.avatar} size="lg" />
      <div className="avatar-uploader__actions">
        <input
          id={inputId}
          type="file"
          accept={PHOTO_TYPES.join(',')}
          className="visually-hidden"
          onChange={handleFile}
          disabled={status.busy}
        />
        <label htmlFor={inputId} className="button button--secondary button--small">
          <UploadIcon size={16} />
          {user.avatar ? 'Change photo' : 'Add photo'}
        </label>
        {user.avatar && (
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={() => save(null, 'Profile photo removed.')}
            disabled={status.busy}
          >
            <TrashIcon size={16} />
            Remove photo
          </button>
        )}
      </div>
      <FormAlert message={status.busy ? null : status.message} tone={status.tone} />
    </div>
  );
}
