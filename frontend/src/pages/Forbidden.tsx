import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const Forbidden: React.FC = () => {
  const { t } = useTranslation()
  return (
    <div style={{ padding: 24 }}>
      <h2>{t('forbidden.title', 'Access denied')}</h2>
      <p>{t('forbidden.message', 'You do not have permission to view this page.')}</p>
      <p>
        <Link to="/">{t('forbidden.home', 'Return to dashboard')}</Link>
      </p>
    </div>
  )
}

export default Forbidden
