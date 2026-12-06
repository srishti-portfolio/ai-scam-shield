import { Link } from 'react-router';
import { ShieldIcon } from '../components/icons.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <main id="main-content" className="not-found">
      <ShieldIcon size={56} />
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="button button--primary">
        Go to Home
      </Link>
    </main>
  );
}
