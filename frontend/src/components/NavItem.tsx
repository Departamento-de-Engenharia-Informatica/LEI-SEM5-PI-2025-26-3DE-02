import React from 'react'
import { NavLink } from 'react-router-dom'

type NavItemProps = {
    to: string
    label: React.ReactNode
    icon?: React.ReactNode
    end?: boolean
}

const NavItem: React.FC<NavItemProps> = ({ to, label, icon, end = false }) => {
    return (
        <li>
            <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                {icon && <span className="nav-icon">{icon}</span>}
                <span className="nav-label">{label}</span>
            </NavLink>
        </li>
    )
}

export default NavItem