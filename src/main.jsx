import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './SkillImportanceTool.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
