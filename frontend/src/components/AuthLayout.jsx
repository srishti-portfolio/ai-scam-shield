import { Link } from 'react-router';
import { LaptopIllustration } from './LaptopIllustration.jsx';
import { Logo } from './Logo.jsx';

/**
 * Two-column layout for sign-in and sign-up: the illustration on one side,
 * the form card on the other (stacked on small screens).
 */
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-page__art">
        <Logo />
        <LaptopIllustration className="auth-page__illustration" />
        <p className="auth-page__tagline">Spot the scam before it spots you.</p>
      </aside>

      <main id="main-content" className="auth-page__panel">
        <div className="auth-card">
          <h1 className="auth-card__title">{title}</h1>
          <p className="auth-card__subtitle">{subtitle}</p>
          {children}
          <p className="auth-card__footer">{footer}</p>
        </div>
        <p className="auth-page__legal">
          <Link to="/privacy">Privacy Policy</Link>
        </p>
      </main>
    </div>
  );
}
