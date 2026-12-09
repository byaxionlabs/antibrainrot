import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// No StrictMode: its double-mounted effects would open the game socket twice in dev.
createRoot(document.getElementById('root')!).render(<App />)
