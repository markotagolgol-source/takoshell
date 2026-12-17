import '@fontsource/press-start-2p'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import App from './App'

// No StrictMode: the terminal is imperative (xterm) and must not double-mount.
createRoot(document.getElementById('root')!).render(<App />)
