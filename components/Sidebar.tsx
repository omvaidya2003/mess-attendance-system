'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'

const navItems = [
  { href: '/dashboard',   icon: '📊', label: 'Dashboard' },
  { href: '/customers',   icon: '👥', label: 'Customers' },
  { href: '/attendance',  icon: '✅', label: 'Attendance' },
  { href: '/payments',    icon: '💰', label: 'Payments' },
  { href: '/reports',     icon: '📋', label: 'Reports' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)

  // Auto-close on route change on mobile
  useEffect(() => { setIsOpen(false) }, [pathname])

  return (
    <>
      {/* Mobile Header Toggle */}
      <div className="mobile-header">
        <div style={{ fontWeight: 700, fontSize: 16 }}>Mess Attendance System</div>
        <button className="mobile-toggle-btn" onClick={() => setIsOpen(!isOpen)}>
          ☰
        </button>
      </div>
      
      {/* Overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={() => setIsOpen(false)} />}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🍽️</div>
        <div>
          <div className="sidebar-logo-text">MessAdmin</div>
          <div className="sidebar-logo-sub">Attendance System</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main Menu</div>
        {navItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link key={item.href} href={item.href}>
              <div className={`nav-item${isActive ? ' active' : ''}`}>
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </div>
            </Link>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {session?.user?.name?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{session?.user?.name || 'Admin'}</div>
            <div className="sidebar-user-role">Administrator</div>
          </div>
          <button
            id="sidebar-logout-btn"
            className="logout-btn"
            onClick={() => signOut({ callbackUrl: '/login' })}
            title="Sign out"
          >
            ↗
          </button>
        </div>
      </div>
      </aside>
    </>
  )
}
