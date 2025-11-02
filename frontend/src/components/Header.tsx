import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import LanguageSelector from './LanguageSelector'

const Header: React.FC = () => {
  const { t } = useTranslation()
  const { isAuthenticated, user, logout } = useAuth()
  return (
    <header className="app-header">
      <div className="header-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Use /logo.png from public folder (place the Malta Freeport logo there) */}
          <div className="logo">
            <img src="/logo.png" alt="Malta Freeport" className="brand-logo" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
          </div>
          <div className="title" style={{ fontWeight: 700, fontSize: 18 }}>{t('app.title')}</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {isAuthenticated ? (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="muted">{user ? `Olá, ${user.username}` : ''}</span>
              <button onClick={() => logout()} style={{ background: 'transparent', border: '1px solid rgba(0,0,0,0.06)', padding: '6px 8px', borderRadius: 6, cursor: 'pointer' }}>{t('app.logout')}</button>
            </div>
          ) : (
            <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>{t('app.login')}</Link>
          )}
          <LanguageSelector />
        </div>
      </div>
    </header>
  )
}

export default Header
