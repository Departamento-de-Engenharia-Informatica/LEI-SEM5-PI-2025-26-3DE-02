import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import Header from './components/Header'
import AppSidebar from './components/AppSidebar'
import MobileNav from './components/MobileNav'
import AppRoutes from './routes'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SidebarProvider, SidebarInset } from './components/ui/sidebar'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

const queryClient = new QueryClient()

const AppContent: React.FC = () => {
    const location = useLocation()
    const { isAuthenticated } = useAuth()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    // Hide sidebar and header on login and callback pages
    const isAuthPage = location.pathname === '/login' || location.pathname === '/auth/callback'

    const handleMenuClick = () => {
        setIsMobileMenuOpen(true)
    }

    const handleMenuClose = () => {
        setIsMobileMenuOpen(false)
    }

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
        <SidebarProvider defaultOpen={false}>
            <div className="app-root flex min-h-screen w-full">
                <AppSidebar />
                <SidebarInset className="flex flex-col flex-1">
                    <Header onMenuClick={handleMenuClick} />
                    <MobileNav isOpen={isMobileMenuOpen} onClose={handleMenuClose} />
                    <main className="flex-1 p-6 lg:p-9">
                        <AppRoutes />
                    </main>
                </SidebarInset>
            </div>
        </SidebarProvider>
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