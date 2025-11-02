import React from 'react'
import { useTranslation } from 'react-i18next'

const Dashboard: React.FC = () => {
  const { t } = useTranslation()

  return (
    <div>
      <h2>{t('app.dashboard')}</h2>
      <p>{t('app.welcome', { name: 'Operator' })}</p>
    </div>
  )
}

export default Dashboard
