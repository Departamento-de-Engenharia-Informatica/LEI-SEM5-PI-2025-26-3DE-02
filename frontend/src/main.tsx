import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './global.css'
import './i18n'
import { Toaster } from "@/presentation/components/ui/toaster";
import { loadConfig } from '@/config/environment';

const container = document.getElementById('root')!
const root = createRoot(container)

// Load config before rendering the app
loadConfig().then(() => {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
          <Toaster />
      </BrowserRouter>
    </React.StrictMode>
  )
}).catch(error => {
  console.error('Failed to load config:', error);
  // Render anyway with fallback config
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
          <Toaster />
      </BrowserRouter>
    </React.StrictMode>
  )
});
