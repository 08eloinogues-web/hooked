import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app'
import { boot } from './lib/store'
void boot(); createRoot(document.getElementById('root')!).render(<App />)
