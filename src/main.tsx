import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Sample } from './screens/Sample.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sample />
  </StrictMode>,
);
