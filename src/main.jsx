import { createRoot } from 'react-dom/client'
// Free fonts (SIL OFL), bundled locally so the app works offline with no external requests.
import '@fontsource/lora/400.css'
import '@fontsource/lora/400-italic.css'
import '@fontsource/lora/700.css'
import '@fontsource/lora/700-italic.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import '@fontsource/amiri/400.css'
import '@fontsource/amiri/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import './styles.css'
import './ribbon.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
