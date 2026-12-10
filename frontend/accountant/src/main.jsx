import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import './theme.css'
import ContextProvider from './context/Context.jsx'
import { startA11y } from './utils/a11y'

startA11y()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ContextProvider>
        <App />
      </ContextProvider>

    </BrowserRouter>

  </StrictMode>,
)
