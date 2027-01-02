import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// import fonts
import "@fontsource/crimson-pro/600.css";
import "@fontsource/crimson-pro/700.css";
import "@fontsource/inria-sans/400.css";
import "@fontsource/inria-sans/700.css";

import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
