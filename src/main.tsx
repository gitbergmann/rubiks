import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { InputProvider } from './components/InputProvider.tsx'

createRoot(document.getElementById('root')!).render(
    <InputProvider>
        <App />
    </InputProvider>
)
