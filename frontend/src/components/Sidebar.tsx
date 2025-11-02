import React from 'react'
import { useTranslation } from 'react-i18next'
import NavItem from './NavItem'
import { HomeIcon, UsersIcon, CubeIcon, ArchiveBoxIcon, KeyIcon } from '@heroicons/react/24/outline'

const Sidebar: React.FC = () => {
  const { t } = useTranslation()
  return (
    <nav className="sidebar-nav" aria-label="Main navigation">
      <ul>
        <NavItem to="/" label={t('app.dashboard')} icon={<HomeIcon />} end />
        <NavItem to="/vessels" label="Vessels" icon={<CubeIcon />} />
        <NavItem to="/staff" label="Staff Members" icon={<UsersIcon />} />
        <NavItem to="/storage" label="Storage Areas" icon={<ArchiveBoxIcon />} />
        <NavItem to="/login" label={t('app.login')} icon={<KeyIcon />} />
      </ul>
    </nav>
  )
}

export default Sidebar
