import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import LanguageSelector from './LanguageSelector'

const HEADER_HEIGHT = '68px'

interface HeaderProps {
    onMenuClick?: () => void
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
    const { t } = useTranslation()
    const { isAuthenticated, user, logout } = useAuth()
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10)
        window.addEventListener('scroll', onScroll, { passive: true })

        document.documentElement.style.setProperty('--app-header-height', HEADER_HEIGHT)

        return () => {
            window.removeEventListener('scroll', onScroll)
            document.documentElement.style.removeProperty('--app-header-height')
        }
    }, [])

    const headerStyle: React.CSSProperties = {
        position: 'sticky',
        top: 0,
        zIndex: 50,
        height: HEADER_HEIGHT,
        display: 'flex',
        alignItems: 'center',
        backdropFilter: 'blur(12px) saturate(180%)',
        WebkitBackdropFilter: 'blur(12px) saturate(180%)',
        backgroundColor: scrolled ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.78)',
        boxShadow: scrolled ? '0 8px 24px rgba(0,0,0,0.08)' : '0 1px 3px rgba(0,0,0,0.04)',
        transition: 'background-color 280ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 280ms cubic-bezier(0.4, 0, 0.2, 1)',
    }

    return (
        <header className="app-header" style={headerStyle}>
            <div className="header-inner" style={{ width: '100%', padding: '0 20px', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {/* Hamburguer Menu Button - Only visible on mobile */}
                    {isAuthenticated && onMenuClick && (
                        <button
                            onClick={onMenuClick}
                            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-all duration-300"
                            aria-label="Open menu"
                        >
                            <Menu className="w-6 h-6 text-foreground" />
                        </button>
                    )}

                    <div className="logo">
                        <img
                            src="/logo.png"
                            alt="Malta Freeport"
                            className="brand-logo"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                    </div>
                    <div className="title" style={{
                        fontWeight: 700,
                        fontSize: 19,
                        background: 'linear-gradient(135deg, hsl(215 90% 48%) 0%, hsl(185 70% 50%) 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text'
                    }}>
                        {t('app.title')}
                    </div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
                    {isAuthenticated ? (
                        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                            <span style={{
                                fontSize: '14.5px',
                                color: 'hsl(215 18% 35%)',
                                fontWeight: 500
                            }}
                            className="hidden sm:inline"
                            >
                                {user ? `Hello, ${user.name}` : ''}
                            </span>
                            <span style={{
                                fontSize: '12px',
                                padding: '4px 10px',
                                borderRadius: 8,
                                background: 'linear-gradient(135deg, hsl(210 90% 48% / 0.12) 0%, hsl(185 70% 50% / 0.12) 100%)',
                                color: 'hsl(210 90% 45%)',
                                fontWeight: 600,
                                border: '1px solid hsl(210 90% 48% / 0.2)',
                                letterSpacing: '0.02em'
                            }}
                            className="hidden md:inline"
                            >
                                {user?.role}
                            </span>
                            <button
                                onClick={() => logout()}
                                style={{
                                    background: 'transparent',
                                    border: '1.5px solid hsl(215 20% 88%)',
                                    padding: '8px 16px',
                                    borderRadius: 10,
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: 500,
                                    color: 'hsl(215 18% 35%)',
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'hsl(215 22% 92%)'
                                    e.currentTarget.style.borderColor = 'hsl(215 20% 80%)'
                                    e.currentTarget.style.transform = 'translateY(-1px)'
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'transparent'
                                    e.currentTarget.style.borderColor = 'hsl(215 20% 88%)'
                                    e.currentTarget.style.transform = 'translateY(0)'
                                }}
                            >
                                {t('app.logout')}
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            style={{
                                color: 'hsl(210 90% 48%)',
                                fontWeight: 600,
                                textDecoration: 'none',
                                transition: 'color 0.3s ease'
                            }}
                        >
                            {t('app.login')}
                        </Link>
                    )}
                    <LanguageSelector />
                </div>
            </div>
        </header>
    )
}

export default Header
