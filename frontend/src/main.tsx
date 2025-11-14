import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './global.css'
import './i18n'
import { Toaster } from "@/presentation/components/ui/toaster";

const container = document.getElementById('root')!
const root = createRoot(container)

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
        <Toaster />
    </BrowserRouter>
  </React.StrictMode>
)
