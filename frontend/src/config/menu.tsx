import React from 'react';
import {
  HomeIcon,
  UsersIcon,
  CubeIcon,
  ArchiveBoxIcon,
  ViewfinderCircleIcon,
} from '@heroicons/react/24/outline';
import { Role } from '@/types/User';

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
    icon: <HomeIcon />,
    roles: ['Admin', 'LogisticsOperator', 'PortAuthorityOfficer', 'ShippingAgent'],
  },
  {
    to: '/officer/vessels',
    labelKey: 'menu.vessels',
    icon: <CubeIcon />,
    roles: ['Admin', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/vessel-types',
    labelKey: 'menu.vesselTypes',
    icon: <CubeIcon />,
    roles: ['Admin', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/docks',
    labelKey: 'menu.docks',
    icon: <CubeIcon />,
    roles: ['Admin', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/representatives',
    labelKey: 'menu.representatives',
    icon: <CubeIcon />,
    roles: ['Admin', 'PortAuthorityOfficer'],
  },
  {
    to: '/officer/organizations',
    labelKey: 'menu.organizations',
    icon: <CubeIcon />,
    roles: ['Admin', 'PortAuthorityOfficer'],
  },
  {
    to: '/operator/qualifications',
    labelKey: 'menu.qualifications',
    icon: <CubeIcon />,
    roles: ['Admin', 'LogisticsOperator'],
  },
  {
    to: '/operator/staffMembers',
    labelKey: 'menu.staffMembers',
    icon: <CubeIcon />,
    roles: ['Admin', 'LogisticsOperator'],
  },
  { to: '/staff', labelKey: 'menu.staff', icon: <UsersIcon />, roles: ['Admin'] },
  {
    to: '/storage',
    labelKey: 'menu.storage',
    icon: <ArchiveBoxIcon />,
    roles: ['Admin', 'LogisticsOperator'],
  },
  {
    to: '/port3d',
    labelKey: 'menu.port3d',
    icon: <ViewfinderCircleIcon />,
    roles: ['Admin', 'LogisticsOperator', 'PortAuthorityOfficer', 'ShippingAgent'],
  },
];

export default menu;
