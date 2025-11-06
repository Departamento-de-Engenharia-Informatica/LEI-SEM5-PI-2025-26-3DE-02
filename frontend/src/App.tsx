import React from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import AppRoutes from './routes'
import { AuthProvider } from './contexts/AuthContext'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

const queryClient = new QueryClient()

const App: React.FC = () => {
    return (
        <AuthProvider>
            {/* 3. Envolver a aplicação com o QueryClientProvider */}
            <QueryClientProvider client={queryClient}>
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
                <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
        </AuthProvider>
    )
}

export default App