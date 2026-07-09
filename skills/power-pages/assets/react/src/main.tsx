import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './styles/theme.css'

// HashRouter (NOT BrowserRouter) is REQUIRED on Power Pages code sites.
// Power Pages serves the SPA without a server-side fallback to index.html, so with
// BrowserRouter any deep link (/about), hard refresh, or browser back/forward lands on a
// real server path that does not exist -> the Power Pages "Page Not Found" (404) screen.
// HashRouter keeps all routing after the URL hash (/#/about), so every request still hits
// index.html. <Routes>/<Route>/<Link>/useLocation() are all unchanged; only the wrapper differs.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
