import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import menu from '@/config/menu';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/presentation/components/ui/sidebar';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const AppSidebar: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { open, setOpen } = useSidebar();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const role = user?.role;

  const visibleMenu = menu.filter((m) => {
    if (!m.roles || m.roles.length === 0) return true;
    if (!role) return false;
    return m.roles.includes(role as any);
  });

  return (
    <Sidebar
      className="border-r border-sidebar-border bg-slate-900"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      collapsible="icon"
      variant="sidebar"
      >

      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          {open && (
            <>
              <div className="flex h-10 w-15 items-center justify-center rounded-lg bg-sidebar-primary">
                <div className="logo">
                  <img
                    src="/logo.png"
                    alt="Malta Freeport"
                    className="brand-logo"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                </div>
              </div>
              <div>
                <h1 className="text-lg font-bold text-sidebar-foreground">Malta Freeport</h1>
                <p className="text-xs text-sidebar-foreground/60">{t('app.title')}</p>
              </div>
            </>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
            {visibleMenu.map((item) => (
              <SidebarMenuItem key={item.labelKey}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.to)}
                  className={isActive(item.to)
                    ? "bg-blue-600 text-white hover:bg-blue-700 hover:text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"}
                >
                  <NavLink to={item.to} className="flex items-center gap-2 group">
                    {React.cloneElement(item.icon as React.ReactElement, {
                      className: isActive(item.to) ? "h-4 w-4 text-white" : "h-4 w-4"
                    })}
                    {open && <span className={isActive(item.to) ? "text-white font-semibold" : ""}>{t(item.labelKey)}</span>}
                    {open && isActive(item.to) && (
                      <ChevronRight className="ml-auto h-4 w-4 text-white" />
                    )}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
};

export default AppSidebar;