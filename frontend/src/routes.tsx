import React from 'react'
import {Routes, Route, Navigate} from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import GoogleCallback from './pages/GoogleCallback'
import VesselsPage from './pages/officer/Vessels'
import Port3D from './pages/Port3D'
import Forbidden from './pages/Forbidden'
import ProtectedRoute from './components/ProtectedRoute'
import VesselTypesPage from './pages/officer/VesselTypes';
import DocksPage from './pages/officer/Docks';
import RepresentativesPage from '@/pages/officer/Representatives';
import OrganizationsPage from '@/pages/officer/Organizations';
import QualificationsPage from '@/pages/operator/Qualifications';
import StaffMembersPage from '@/pages/operator/StaffMembers';

const AppRoutes: React.FC = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login/>}/>
            <Route path="/auth/callback" element={<GoogleCallback/>}/>

            {/* Dashboard: any authenticated role */}
            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Dashboard/>
                    </ProtectedRoute>
                }
            />

            {/* Vessels: admin and Port Authority Officer */}
            <Route
                path="/officer/vessels"
                element={
                    <ProtectedRoute allowedRoles={['Admin', 'PortAuthorityOfficer']}>
                        <VesselsPage/>
                    </ProtectedRoute>
                }
            />

            {/* VesselTypes: admin and Port Authority Officer */}
            <Route
                path="/officer/vessel-types"
                element={
                    <ProtectedRoute allowedRoles={['Admin', 'PortAuthorityOfficer']}>
                        <VesselTypesPage/>
                    </ProtectedRoute>
                }
            />

          <Route
            path="/officer/docks"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'PortAuthorityOfficer']}>
                <DocksPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/officer/representatives"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'PortAuthorityOfficer']}>
                <RepresentativesPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/officer/organizations"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'PortAuthorityOfficer']}>
                <OrganizationsPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/operator/qualifications"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'LogisticsOperator']}>
                <QualificationsPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/operator/staffMembers"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'LogisticsOperator']}>
                <StaffMembersPage/>
              </ProtectedRoute>
            }
          />

            {/* 3D Port View: all authenticated users */}
            <Route
                path="/port3d"
                element={
                    <ProtectedRoute>
                        <Port3D/>
                    </ProtectedRoute>
                }
            />

            <Route path="/forbidden" element={<Forbidden/>}/>
            <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
    )
}

export default AppRoutes