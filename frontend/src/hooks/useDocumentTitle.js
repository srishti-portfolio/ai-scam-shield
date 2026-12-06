import { useEffect } from 'react';

const APP_NAME = 'AI Scam Shield';

/**
 * Sets the browser tab title for each page, which screen readers announce
 * when the route changes.
 *
 * @param {string} pageTitle
 */
export function useDocumentTitle(pageTitle) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
  }, [pageTitle]);
}
