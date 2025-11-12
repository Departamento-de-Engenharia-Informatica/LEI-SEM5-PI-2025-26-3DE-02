import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import LanguageSelector from './LanguageSelector'

const HEADER_HEIGHT = '64px'

const Header: React.FC = () => {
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
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        backgroundColor: scrolled ? 'rgba(255,255,255,0.90)' : 'rgba(255,255,255,0.72)',
        boxShadow: scrolled ? '0 6px 18px rgba(0,0,0,0.08)' : 'none',
        transition: 'background-color 180ms ease, box-shadow 180ms ease',
    }

    return (
        <header className="app-header" style={headerStyle}>
            <div className="header-inner" style={{ width: '100%', padding: '0 16px', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="logo">
                        <img
                            src="/logo.png"
                            alt="Malta Freeport"
                            className="brand-logo"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                    </div>
                    <div className="title" style={{ fontWeight: 700, fontSize: 18 }}>
                        {t('app.title')}
                    </div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
                    {isAuthenticated ? (
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <span className="muted">{user ? `Hello, ${user.name}` : ''}</span>
                            <span style={{ 
                                fontSize: '0.75rem',
                                padding: '2px 8px',
                                borderRadius: 4,
                                backgroundColor: 'rgba(0,0,0,0.05)',
                                color: 'rgba(0,0,0,0.6)'
                            }}>
                                {user?.role}
                            </span>
                            <button
                                onClick={() => logout()}
                                style={{
                                    background: 'transparent',
                                    border: '1px solid rgba(0,0,0,0.06)',
                                    padding: '6px 8px',
                                    borderRadius: 6,
                                    cursor: 'pointer',
                                }}
                            >
                                {t('app.logout')}
                            </button>
                        </div>
                    ) : (
                        <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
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
