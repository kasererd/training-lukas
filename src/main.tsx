import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Sample } from './screens/Sample.tsx';
import { requestPersistence } from './storage/db.ts';
import './styles.css';

// Without the promise of the browser the app still works, the data is just less protected.
requestPersistence().catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sample />
  </StrictMode>,
);
