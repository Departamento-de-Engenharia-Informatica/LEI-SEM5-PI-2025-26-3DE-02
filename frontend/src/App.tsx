import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '@/presentation/components/Header';
import AppSidebar from '@/presentation/components/AppSidebar';
import MobileNav from '@/presentation/components/MobileNav';
import AppRoutes from './routes';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SidebarProvider, SidebarInset } from '@/presentation/components/ui/sidebar';
import { PrivacyPolicyNotice } from '@/modules/privacy-policy';
import SiteFooter from '@/presentation/components/SiteFooter';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const queryClient = new QueryClient();

const AppContent: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Hide sidebar and header on login and callback pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/auth/callback';

  const handleMenuClick = () => {
    setIsMobileMenuOpen(true);
  };

  const handleMenuClose = () => {
    setIsMobileMenuOpen(false);
  };

  if (isAuthPage || !isAuthenticated) {
    return (
      <div className="app-root">
        <main className="w-full">
          <AppRoutes />
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen={false}>
      <div className="app-root flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1">
          <Header onMenuClick={handleMenuClick} />
          <MobileNav isOpen={isMobileMenuOpen} onClose={handleMenuClose} />
          <PrivacyPolicyNotice />
          <main className="flex-1 p-6 lg:p-9">
            <AppRoutes />
          </main>
          <SiteFooter />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <AppContent />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </AuthProvider>
  );
};

export default App;
