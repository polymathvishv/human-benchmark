import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import posthog from 'posthog-js'

// Guard: posthog uses window APIs that don't exist in SSR/Node
if (typeof window !== 'undefined') {
  posthog.init(import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string, {
    api_host: import.meta.env.VITE_POSTHOG_HOST as string,
  })
}

const rootEl = document.getElementById('root')!
const appTree = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Dynamic Vercel SSR routes (/teams/:slug) inject crawler-readable HTML marked with
// data-dynamic-ssr so mounting via createRoot avoids React hydration mismatch warnings.
if (rootEl.hasAttribute('data-dynamic-ssr')) {
  rootEl.removeAttribute('data-dynamic-ssr')
  createRoot(rootEl).render(appTree)
} else {
  hydrateRoot(rootEl, appTree)
}
