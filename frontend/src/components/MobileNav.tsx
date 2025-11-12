import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import NavItem from './NavItem'
import menu from '../config/menu'
import { useAuth } from '@/contexts/AuthContext'

interface MobileNavProps {
    isOpen: boolean
    onClose: () => void
}

const MobileNav: React.FC<MobileNavProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation()
    const { user } = useAuth()

    const role = user?.role

    const visibleMenu = menu.filter((m) => {
        if (!m.roles || m.roles.length === 0) return true
        if (!role) return false
        return m.roles.includes(role as any)
    })

    // Prevent body scroll when mobile menu is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }

        return () => {
            document.body.style.overflow = ''
        }
    }, [isOpen])

    // Close menu on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        }

        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [isOpen, onClose])

    if (!isOpen) return null

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Mobile Sidebar */}
            <aside
                className="fixed top-0 left-0 bottom-0 w-[280px] bg-slate-900 z-50 lg:hidden shadow-2xl animate-slide-in"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-sidebar-border bg-slate-900">
                    <h2 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                        {t('app.title')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all duration-300"
                        aria-label="Close menu"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="sidebar-nav p-4 overflow-y-auto h-[calc(100vh-88px)]" aria-label="Mobile navigation">
                    <ul>
                        {visibleMenu.map((item) => (
                            <div key={item.to} onClick={onClose}>
                                <NavItem
                                    to={item.to}
                                    label={t(item.labelKey)}
                                    icon={item.icon}
                                    end={item.to === '/'}
                                />
                            </div>
                        ))}
                    </ul>
                </nav>
            </aside>
        </>
    )
}

export default MobileNav

