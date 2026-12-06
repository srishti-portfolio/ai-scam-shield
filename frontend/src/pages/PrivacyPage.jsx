import { Link } from 'react-router';
import { Logo } from '../components/Logo.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export const POLICY_UPDATED = '6 December 2026';

const SECTIONS = [
  {
    title: 'What we collect',
    points: [
      'Your name, email address and a securely hashed password (we never store or see your actual password).',
      'An optional profile photo, resized in your browser before upload.',
      'The emails, messages, links and website addresses you choose to check, the results, and questions you ask the AI Assistant.',
      'The date and time you accepted this policy.',
    ],
  },
  {
    title: 'How we use it',
    points: [
      'To check content for scams and show you the result.',
      'To keep your History, so you can look back at past checks.',
      'We do not sell your data, show ads, or use your content to build profiles about you.',
    ],
  },
  {
    title: 'Who processes it',
    points: [
      'Content you check and questions you ask are sent to Google Gemini to generate the analysis or answer.',
      'Links may be checked against Google Safe Browsing. Only the link is sent, never your account details.',
      'Your account and history are stored in a Neon Postgres database. The app runs on Render and Vercel.',
    ],
  },
  {
    title: 'How we protect it',
    points: [
      'All traffic is encrypted with HTTPS, and passwords are hashed with bcrypt.',
      'Sessions expire automatically and end when you close the tab. Changing your password signs out other devices.',
      'Every request is checked so that you can only ever see or change your own data.',
    ],
  },
  {
    title: 'Your choices',
    points: [
      'Avoid pasting passwords, card numbers or one-time codes. The checks do not need them.',
      'Delete single History entries or clear your whole History at any time.',
      'Delete your account from the You tab. This permanently removes your profile and all History.',
    ],
  },
];

export default function PrivacyPage() {
  useDocumentTitle('Privacy Policy');

  return (
    <div className="legal-page">
      <header className="legal-page__header">
        <Link to="/" aria-label="AI Scam Shield, go to Home">
          <Logo />
        </Link>
      </header>
      <main id="main-content" className="legal-page__content card">
        <h1>Privacy Policy</h1>
        <p className="legal-page__updated">Last updated {POLICY_UPDATED}</p>
        <p>
          AI Scam Shield helps you spot scams. To do that, we handle a small amount of personal
          information. This page explains, in plain language, what we collect and why.
        </p>
        {SECTIONS.map(({ title, points }) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          <Link to="/">Back to AI Scam Shield</Link>
        </p>
      </main>
    </div>
  );
}
