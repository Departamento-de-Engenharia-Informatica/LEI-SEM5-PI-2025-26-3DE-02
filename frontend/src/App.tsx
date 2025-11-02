import React from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import AppRoutes from './routes'
import { AuthProvider } from './contexts/AuthContext'

const App: React.FC = () => {
  return (
    <AuthProvider>
      <div className="app-root">
        <Header />
        <div className="app-body">
          <aside className="app-sidebar">
            <Sidebar />
          </aside>
          <main className="app-main">
            <AppRoutes />
          </main>
        </div>
      </div>
    </AuthProvider>
  )
}

export default App
