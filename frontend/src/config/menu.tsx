import React from 'react';
import {
  Home,
  Ship,
  Anchor,
  Users,
  Building2,
  Award,
  UserCog,
  Boxes,
  Map,
  Layers,
  ShieldCheck,
  Warehouse,
  Calendar,
  CalendarClock,
  ClipboardList,
  FileText,
  ClipboardCheck,
  AlertOctagon,
  AlertTriangle,
  Tags,
  ClipboardType,
} from 'lucide-react';
import { Role } from '@/domain/auth/entities/User';



export type MenuItem = {
  to: string;
  labelKey: string;
  icon: React.ReactNode;
  roles?: Role[];
};

const menu: MenuItem[] = [
  {
    to: '/',
    labelKey: 'menu.dashboard',
    icon: <Home className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/vessels',
    labelKey: 'menu.vessels',
    icon: <Ship className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/vessel-types',
    labelKey: 'menu.vesselTypes',
    icon: <Layers className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/vessel-visits',
    labelKey: 'menu.vesselVisits',
    icon: <Calendar className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer', 'ShippingAgent'],
  },
  {
    to: '/officer/docks',
    labelKey: 'menu.docks',
    icon: <Anchor className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/dock-rebalancing',
    labelKey: 'menu.dockRebalancing',
    icon: <Map className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/storage-areas',
    labelKey: 'menu.storageAreas',
    icon: <Warehouse className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/representatives',
    labelKey: 'menu.representatives',
    icon: <Users className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/organizations',
    labelKey: 'menu.organizations',
    icon: <Building2 className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/operator/qualifications',
    labelKey: 'menu.qualifications',
    icon: <Award className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/staffMembers',
    labelKey: 'menu.staffMembers',
    icon: <UserCog className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/resources',
    labelKey: 'menu.resources',
    icon: <Boxes className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/scheduling',
    labelKey: 'menu.scheduling',
    icon: <CalendarClock className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/operation-plans',
    labelKey: 'menu.operationPlans',
    icon: <ClipboardList className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/vessel-visit-executions',
    labelKey: 'menu.vesselVisitExecutions',
    icon: <ClipboardCheck className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/incidents',
    labelKey: 'menu.incidents',
    icon: <AlertOctagon className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/operator/complementary-tasks',
    labelKey: 'menu.complementaryTasks',
    icon: <ClipboardType className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator'],
  },
  {
    to: '/officer/incident-types',
    labelKey: 'menu.incidentTypes',
    icon: <AlertTriangle className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {
    to: '/supervisor/complementary-task-categories',
    labelKey: 'menu.complementaryTaskCategories',
    icon: <Tags className="w-5 h-5" />,
    roles: ['Administrator', 'PortAuthorityOfficer'],
  },
  {

    to: '/admin/users',
    labelKey: 'menu.userManagement',
    icon: <ShieldCheck className="w-5 h-5" />,
    roles: ['Administrator'],
  },
  {
    to: '/admin/privacy-policy',
    labelKey: 'menu.privacyPolicy',
    icon: <FileText className="w-5 h-5" />,
    roles: ['Administrator'],
  },
  {
    to: '/port3d',
    labelKey: 'menu.port3d',
    icon: <Map className="w-5 h-5" />,
    roles: ['Administrator', 'LogisticsOperator', 'PortAuthorityOfficer', "ShippingAgent"],
  },
];

export default menu;
