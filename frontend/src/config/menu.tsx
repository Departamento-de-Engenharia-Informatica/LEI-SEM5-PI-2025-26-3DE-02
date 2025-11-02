import React from 'react'
import { HomeIcon, UsersIcon, CubeIcon, ArchiveBoxIcon, ViewfinderCircleIcon } from '@heroicons/react/24/outline'

export type Role = 'admin' | 'operator' | 'viewer'

export type MenuItem = {
  to: string
  labelKey: string
  icon: React.ReactNode
  roles?: Role[]
}

const menu: MenuItem[] = [
  { to: '/', labelKey: 'menu.dashboard', icon: <HomeIcon />, roles: ['admin', 'operator', 'viewer'] },
  { to: '/vessels', labelKey: 'menu.vessels', icon: <CubeIcon />, roles: ['admin', 'operator'] },
  { to: '/staff', labelKey: 'menu.staff', icon: <UsersIcon />, roles: ['admin'] },
  { to: '/storage', labelKey: 'menu.storage', icon: <ArchiveBoxIcon />, roles: ['admin', 'operator'] },
  { to: '/port3d', labelKey: 'menu.port3d', icon: <ViewfinderCircleIcon />, roles: ['admin', 'operator', 'viewer'] }
]

export default menu
