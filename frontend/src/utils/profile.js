/**
 * Works out which profile fields actually changed, so the API only receives
 * real updates. An email change carries the current password with it.
 *
 * @param {{ name: string, email: string }} user The signed-in user.
 * @param {{ name: string, email: string, currentPassword: string }} values Form values.
 */
export function collectProfileChanges(user, { name, email, currentPassword }) {
  const changes = {};
  if (name.trim() !== user.name) changes.name = name.trim();
  if (email.trim().toLowerCase() !== user.email) {
    changes.email = email.trim();
    changes.currentPassword = currentPassword;
  }
  return changes;
}
