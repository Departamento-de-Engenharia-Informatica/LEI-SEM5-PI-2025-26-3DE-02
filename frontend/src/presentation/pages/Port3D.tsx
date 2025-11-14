/**
 * PÃ¡gina Port3D - VisualizaÃ§Ã£o 3D do Porto
 * Sprint B - User Story 3.3.1
 * 
 * Esta pÃ¡gina renderiza o componente de visualizaÃ§Ã£o 3D em tela cheia
 */

import { useTranslation } from 'react-i18next'
import Port3DView from '../components/3d/Port3DView'

const Port3D = () => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col h-screen">
      {/* Header da pÃ¡gina */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 shadow-lg">
        <h1 className="text-2xl font-bold">{t('menu.port3d')}</h1>
        <p className="text-sm opacity-90">{t('port3d.description')}</p>
      </div>

      {/* VisualizaÃ§Ã£o 3D em tela cheia */}
      <div className="flex-1 overflow-hidden">
        <Port3DView />
      </div>
    </div>
  )
}

export default Port3D
