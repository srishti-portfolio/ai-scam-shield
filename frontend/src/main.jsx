import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import './styles/global.css';

/**
 * Mounts the app into the given element.
 * @param {HTMLElement} container
 */
export function mount(container) {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>,
  );
  return root;
}

const container = document.getElementById('root');
if (container) mount(container);
