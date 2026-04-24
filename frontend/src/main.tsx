import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { armsLogger } from './logging/armsLogger'
import { installGlobalErrorHandlers } from './logging/globalErrorHandlers'
import { RootErrorBoundary } from './logging/RootErrorBoundary'

installGlobalErrorHandlers()
armsLogger.debug(
  'ARMS SPA bootstrap',
  import.meta.env.MODE,
  `api=${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'}`,
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>,
)
