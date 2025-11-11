import React from 'react'
import {Routes, Route, Navigate} from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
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

            {/* Dashboard: any authenticated role */}
            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Dashboard/>
                    </ProtectedRoute>
                }
            />

            {/* Vessels: admin and operator */}
            <Route
                path="/officer/vessels"
                element={
                    <ProtectedRoute allowedRoles={['Administrator', 'Port Authority Officer']}>
                        <VesselsPage/>
                    </ProtectedRoute>
                }
            />

            {/* VesselTypes: admin and operator */}
            <Route
                path="/officer/vessel-types"
                element={
                    <ProtectedRoute allowedRoles={['Administrator', 'Port Authority Officer']}>
                        <VesselTypesPage/>
                    </ProtectedRoute>
                }
            />

          <Route
            path="/officer/docks"
            element={
              <ProtectedRoute allowedRoles={['Administrator', 'Port Authority Officer']}>
                <DocksPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/officer/representatives"
            element={
              <ProtectedRoute allowedRoles={['Administrator', 'Port Authority Officer']}>
                <RepresentativesPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/officer/organizations"
            element={
              <ProtectedRoute allowedRoles={['Administrator', 'Port Authority Officer']}>
                <OrganizationsPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/operator/qualifications"
            element={
              <ProtectedRoute allowedRoles={['Administrator', 'Logistics Operator']}>
                <QualificationsPage/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/operator/staffMembers"
            element={
              <ProtectedRoute allowedRoles={['Administrator', 'Logistics Operator']}>
                <StaffMembersPage/>
              </ProtectedRoute>
            }
          />

            {/* 3D Port View: all authenticated users */}
            <Route
                path="/port3d"
                element={
                    <ProtectedRoute allowedRoles={['Administrator', 'Logistics Operator', 'viewer']}>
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