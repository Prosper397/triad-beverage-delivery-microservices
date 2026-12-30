import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initialiserTheme } from '@/utils/theme'

import App from './App'
import './index.css'

const racine = document.getElementById('root')
if (!racine) throw new Error('Élément #root absent de index.html.')

initialiserTheme()

// En production, une erreur retenue par une ErrorBoundary ne détaille rien dans la console.
createRoot(racine, import.meta.env.PROD ? { onCaughtError: () => undefined } : undefined).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
