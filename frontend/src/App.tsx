import React from 'react'
import { useLocation } from 'react-router-dom'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import AppRoutes from './routes'
import { AuthProvider, useAuth } from './contexts/AuthContext'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

const queryClient = new QueryClient()

const AppContent: React.FC = () => {
    const location = useLocation()
    const { isAuthenticated } = useAuth()
    
    // Hide sidebar and header on login and callback pages
    const isAuthPage = location.pathname === '/login' || location.pathname === '/auth/callback'
    const showLayout = isAuthenticated && !isAuthPage

    if (isAuthPage || !isAuthenticated) {
        return (
            <div className="app-root">
                <main className="w-full">
                    <AppRoutes />
                </main>
            </div>
        )
    }

    return (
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
    )
}

const App: React.FC = () => {
    return (
        <AuthProvider>
            <QueryClientProvider client={queryClient}>
                <AppContent />
                <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
        </AuthProvider>
    )
}

export default App