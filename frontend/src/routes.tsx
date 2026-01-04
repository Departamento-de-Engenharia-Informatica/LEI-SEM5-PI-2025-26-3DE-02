import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '@/presentation/pages/Dashboard';
import { LoginPage, GoogleCallbackPage, UserManagementPage, ActivationPage } from '@/modules/auth';
import VesselsPage from '@/modules/vessel-record';
import Port3D from '@/presentation/pages/Port3D';
import Forbidden from '@/presentation/pages/Forbidden';
import ProtectedRoute from '@/presentation/components/ProtectedRoute';
import VesselTypesPage from '@/modules/vessel-type';
import VesselVisitsPage from '@/modules/vessel-visit';
import VesselVisitExecutionsPage from '@/modules/vessel-visit-execution';
import DocksPage from '@/modules/dock';
import RepresentativesPage from '@/modules/representative';
import OrganizationsPage from '@/modules/organization';
import QualificationsPage from '@/modules/qualification';
import StaffMembersPage from '@/modules/staff-member';
import ResourcesPage from '@/modules/resource';
import StorageAreasPage from '@/modules/storage-area';
import SchedulingPage from '@/modules/scheduling';
import OperationPlansPage from '@/modules/operation-plan';
import DockRebalancingPage from '@/modules/dock-rebalancing';
import { PrivacyPolicyPage, PrivacyPolicyAdminPage } from '@/modules/privacy-policy';
import { IncidentsPage } from '@/presentation/pages/IncidentsPage';
import ComplementaryTaskCategoriesPage from '@/modules/complementary-task-category';
import { ComplementaryTasksPage } from '@/presentation/pages/complementary-task/ComplementaryTasksPage';
import { IncidentTypesPage } from '@/presentation/pages/incident-type/IncidentTypesPage';
import DataRightsPage from '@/presentation/pages/user-profile/DataRightsPage';


const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<GoogleCallbackPage />} />
      <Route path="/activate" element={<ActivationPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route
        path="/data-rights"
        element={
          <ProtectedRoute>
            <DataRightsPage />
          </ProtectedRoute>
        }
      />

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
        path="/officer/vessels"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <VesselsPage />
          </ProtectedRoute>
        }
      />

      {/* VesselTypes: admin and operator */}
      <Route
        path="/officer/vessel-types"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <VesselTypesPage />
          </ProtectedRoute>
        }
      />

      {/* VesselVisits: admin, officer, and shipping agent */}
      <Route
        path="/officer/vessel-visits"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer', 'ShippingAgent']}>
            <VesselVisitsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/officer/docks"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <DocksPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/officer/storage-areas"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <StorageAreasPage />
          </ProtectedRoute>
        }
      />


      <Route
        path="/officer/representatives"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <RepresentativesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/officer/organizations"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <OrganizationsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/operator/qualifications"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <QualificationsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/operator/staffMembers"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <StaffMembersPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/operator/resources"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <ResourcesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/operator/scheduling"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <SchedulingPage />
          </ProtectedRoute>
        }
      />

      {/* Operation Plans: admin and logistics operator (US 4.1.3) */}
      <Route
        path="/operator/operation-plans"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <OperationPlansPage />
          </ProtectedRoute>
        }
      />

      {/* Vessel Visit Executions: admin and logistics operator (US 4.1.7) */}
      <Route
        path="/operator/vessel-visit-executions"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <VesselVisitExecutionsPage />
          </ProtectedRoute>
        }
      />

      {/* Incident Management: admin and logistics operator (US 4.1.13) */}
      <Route
        path="/operator/incidents"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <IncidentsPage />
          </ProtectedRoute>
        }
      />

      {/* Complementary Task Categories: admin and supervisor (US 4.1.14) */}
      <Route
        path="/supervisor/complementary-task-categories"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <ComplementaryTaskCategoriesPage />
          </ProtectedRoute>
        }
      />

      {/* Complementary Tasks: admin and logistics operator (US 4.1.15) */}
      <Route
        path="/operator/complementary-tasks"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator']}>
            <ComplementaryTasksPage />
          </ProtectedRoute>
        }
      />

      {/* Incident Types: admin and officer (US 4.1.12) */}
      <Route
        path="/officer/incident-types"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <IncidentTypesPage />
          </ProtectedRoute>
        }
      />

      {/* Dock Rebalancing: admin and officer (US 4.3.3) */}
      <Route

        path="/officer/dock-rebalancing"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
            <DockRebalancingPage />
          </ProtectedRoute>
        }
      />

      {/* User Management: admin only */}
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['Administrator']}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/privacy-policy"
        element={
          <ProtectedRoute allowedRoles={['Administrator']}>
            <PrivacyPolicyAdminPage />
          </ProtectedRoute>
        }
      />

      {/* 3D Port View: all authenticated users */}
      <Route
        path="/port3d"
        element={
          <ProtectedRoute allowedRoles={['Administrator', 'LogisticsOperator', 'PortAuthorityOfficer', 'ShippingAgent']}>
            <Port3D />
          </ProtectedRoute>
        }
      />

      <Route path="/forbidden" element={<Forbidden />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
