import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from '@/App';
import { loadInitialBundle } from '@/lib/data';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');
const root = createRoot(container);

// The first screen's data chunks are modulepreloaded from index.html, so
// awaiting them here resolves together with the entry and the real page is
// painted straight away — no loading shell to swap out (and shift) later.
loadInitialBundle().then(
  (bundle) => {
    root.render(
      <StrictMode>
        <App initialBundle={bundle} />
      </StrictMode>,
    );
  },
  (e: unknown) => {
    root.render(
      <StrictMode>
        <App initialError={e instanceof Error ? e.message : 'Could not load the roadmap content.'} />
      </StrictMode>,
    );
  },
);
