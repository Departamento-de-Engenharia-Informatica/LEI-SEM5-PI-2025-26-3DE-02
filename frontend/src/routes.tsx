import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Vessels from './pages/Vessels'
import StaffMembers from './pages/StaffMembers'
import StorageAreas from './pages/StorageAreas'
import Port3D from './pages/Port3D'
import Forbidden from './pages/Forbidden'
import ProtectedRoute from './components/ProtectedRoute'

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Dashboard: any authenticated role */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* Vessels: admin and operator */}
      <Route
        path="/vessels"
        element={
          <ProtectedRoute allowedRoles={[ 'admin', 'operator' ]}>
            <Vessels />
          </ProtectedRoute>
        }
      />

      {/* Staff: admin only */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={[ 'admin' ]}>
            <StaffMembers />
          </ProtectedRoute>
        }
      />

      {/* Storage: admin and operator */}
      <Route
        path="/storage"
        element={
          <ProtectedRoute allowedRoles={[ 'admin', 'operator' ]}>
            <StorageAreas />
          </ProtectedRoute>
        }
      />

      {/* 3D Port View: all authenticated users */}
      <Route
        path="/port3d"
        element={
          <ProtectedRoute allowedRoles={[ 'admin', 'operator', 'viewer' ]}>
            <Port3D />
          </ProtectedRoute>
        }
      />

      <Route path="/forbidden" element={<Forbidden />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
