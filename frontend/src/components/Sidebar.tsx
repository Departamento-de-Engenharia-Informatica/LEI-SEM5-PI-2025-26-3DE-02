import React from 'react'
import { useTranslation } from 'react-i18next'
import NavItem from './NavItem'
import menu from '../config/menu'
import { useAuth } from '@/contexts/AuthContext'

const Sidebar: React.FC = () => {
    const { t } = useTranslation()
    const { user } = useAuth()

    const role = user?.role

    const visibleMenu = menu.filter((m) => {
        if (!m.roles || m.roles.length === 0) return true
        if (!role) return false
        return m.roles.includes(role as any)
    })

    return (
        <nav className="sidebar-nav" aria-label="Main navigation">
            <ul>
                {visibleMenu.map((item) => (
                    <NavItem key={item.to} to={item.to} label={t(item.labelKey)} icon={item.icon} end={item.to === '/'} />
                ))}
            </ul>
        </nav>
    )
}

export default Sidebar