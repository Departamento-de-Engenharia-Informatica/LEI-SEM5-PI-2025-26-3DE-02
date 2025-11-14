import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CubeIcon } from '@heroicons/react/24/outline'
import Port3DView from '../components/3d/Port3DView'

const Dashboard = () => {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="p-6 bg-white shadow-sm">
        <h2 className="text-3xl font-bold text-gray-800 px-2">{t('app.dashboard')}</h2>
      </div>

      {/* ConteÃºdo: AppSidebar esquerda + Painel principal direito dedicado ao 3D */}
      <div className="flex">
        {/* AppSidebar (fixa, pequena) */}
        <aside className="w-72 p-6 bg-white border-r h-[calc(100vh-72px)] overflow-auto">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{t('dashboard.quickAccess')}</h3>
              <div className="mt-3 space-y-2">
                <Link to="/vessels" className="block p-3 bg-blue-50 hover:bg-blue-100 rounded-lg">
                  <span className="text-blue-600 font-medium">{t('menu.vessels')}</span>
                </Link>
                <Link to="/storage" className="block p-3 bg-green-50 hover:bg-green-100 rounded-lg">
                  <span className="text-green-600 font-medium">{t('menu.storage')}</span>
                </Link>
                <Link to="/port3d" className="block p-3 bg-purple-50 hover:bg-purple-100 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CubeIcon className="w-5 h-5 text-purple-600" />
                    <span className="text-purple-600 font-medium">{t('menu.port3d')}</span>
                  </div>
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800">{t('dashboard.stats')}</h3>
              <div className="mt-3 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.activeVessels')}</span>
                  <span className="text-2xl font-bold text-blue-600">12</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.availableDocks')}</span>
                  <span className="text-2xl font-bold text-green-600">4</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.warehouses')}</span>
                  <span className="text-2xl font-bold text-orange-600">8</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Painel principal - Ãºnico propÃ³sito: VisualizaÃ§Ã£o 3D (apenas o Port3DView) */}
        <main className="flex-1 bg-white p-0">
          {/* O Port3DView fica diretamente aqui e ocupa todo o espaÃ§o disponÃ­vel */}
          <div className="h-[calc(100vh-72px)] w-full">
            <Port3DView />
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
