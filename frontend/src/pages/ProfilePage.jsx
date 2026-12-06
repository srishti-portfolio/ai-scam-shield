import { CyberStrip } from '../components/Decorations.jsx';
import { SignOutIcon } from '../components/icons.jsx';
import { AvatarUploader } from '../components/profile/AvatarUploader.jsx';
import { ChangePasswordForm } from '../components/profile/ChangePasswordForm.jsx';
import { DeleteAccountSection } from '../components/profile/DeleteAccountSection.jsx';
import { ProfileDetailsForm } from '../components/profile/ProfileDetailsForm.jsx';
import { EMPOWER_LINE } from '../constants.js';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { formatMonthYear } from '../utils/format.js';

export default function ProfilePage() {
  useDocumentTitle('You');
  const { user, signOut } = useAuth();

  return (
    <div className="page page--profile">
      <header className="card profile-hero">
        <AvatarUploader />
        <div className="profile-hero__text">
          <p className="eyebrow">You</p>
          <h1>{user.name}</h1>
          <p className="profile-hero__email">{user.email}</p>
          {user.createdAt && (
            <p className="profile-hero__since">Protected since {formatMonthYear(user.createdAt)}</p>
          )}
        </div>
      </header>

      <div className="profile-grid">
        <section className="card" aria-labelledby="details-heading">
          <h2 id="details-heading">Your details</h2>
          <ProfileDetailsForm />
        </section>

        <section className="card" aria-labelledby="password-heading">
          <h2 id="password-heading">Password</h2>
          <ChangePasswordForm />
        </section>
      </div>

      <section className="card account-actions" aria-labelledby="account-heading">
        <h2 id="account-heading">Account</h2>
        <div className="button-row">
          <button type="button" className="button button--secondary" onClick={signOut}>
            <SignOutIcon size={18} />
            Sign out
          </button>
        </div>
        <DeleteAccountSection />
      </section>

      <footer className="empower-line">
        <p>{EMPOWER_LINE}</p>
      </footer>
      <CyberStrip placement="bottom" count={9} />
    </div>
  );
}
