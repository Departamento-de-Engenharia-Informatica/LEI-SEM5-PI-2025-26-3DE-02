import React from 'react'
import { useTranslation } from 'react-i18next'

const STORAGE_KEY = 'app_lang'

const LanguageSelector: React.FC = () => {
  const { i18n, t } = useTranslation()

  const setLang = (lng: string) => {
    i18n.changeLanguage(lng)
    try {
      localStorage.setItem(STORAGE_KEY, lng)
    } catch (e) {
      // ignore
    }
  }

  const current = i18n.language?.startsWith('pt') ? 'pt' : 'en'

  return (
    <div className="lang-toggle" role="tablist" aria-label={t('language.select_label', 'Select language')}>
      <button
        aria-pressed={current === 'pt'}
        className={`lang-button ${current === 'pt' ? 'active' : ''}`}
        onClick={() => setLang('pt')}
        title={t('language.pt', 'PortuguÃªs')}
      >
        PT
      </button>
      <span className="lang-sep">|</span>
      <button
        aria-pressed={current === 'en'}
        className={`lang-button ${current === 'en' ? 'active' : ''}`}
        onClick={() => setLang('en')}
        title={t('language.en', 'English')}
      >
        EN
      </button>
    </div>
  )
}

export default LanguageSelector
