'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import {
  Activity,
  Bell,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageOpen,
  Pill,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'

import { useAuth } from './auth-provider'
import { Brand } from './auth-screen'

const links = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/medicines', label: 'Medicines', icon: Pill },
  { href: '/inventory', label: 'Inventory', icon: Boxes },
  { href: '/predictions', label: 'Stockout prediction', icon: Activity },
  { href: '/analytics', label: 'Analytics & reports', icon: PackageOpen },
  { href: '/assistant', label: 'AI assistant', icon: Sparkles },
  { href: '/profile', label: 'My profile', icon: UserRound },
]

const titles: Record<string, string> = {
  dashboard: 'Dashboard',
  medicines: 'Medicine management',
  inventory: 'Inventory management',
  predictions: 'Stockout prediction',
  analytics: 'Analytics & reports',
  assistant: 'AI assistant',
  profile: 'My profile',
  notifications: 'Notifications',
}

export function AppShell({
  section,
  children,
}: {
  section: string
  children: React.ReactNode
}) {
  const { session, logout } = useAuth()
  const router = useRouter()
  const path = usePathname()

  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState('2026')

  useEffect(() => {
    if (!session) {
      router.replace('/login')
    }
  }, [session, router])

  useEffect(() => {
    setYear(String(new Date().getFullYear()))
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [path])

  if (!session) {
    return (
      <main className="loading-page">
        <div className="loading-card">
          <div className="loading-spinner" />
          <p>Preparing your workspace...</p>
        </div>
      </main>
    )
  }

  const email = session.user.email || ''
  const initial = email.charAt(0).toUpperCase()
  const username = email.split('@')[0]

  return (
    <div className={`app-layout ${collapsed ? 'is-collapsed' : ''}`}>

      {open && (
        <button
          className="sidebar-backdrop"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>

        <div className="side-brand">
          <Brand light />

          <button
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <ChevronLeft size={18} />
            )}
          </button>

          <button
            className="mobile-close"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="side-label">MAIN MENU</div>

        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => {
            const active = path === href

            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                className={`side-link ${active ? 'active' : ''}`}
                onClick={() => setOpen(false)}
              >
                <Icon size={19} strokeWidth={1.9} />
                <span className="nav-label">{label}</span>

                {href === '/assistant' && (
                  <span className="ai-tag">AI</span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="side-bottom">

          <div className="side-help">
            <CircleHelp size={19} />

            <div className="help-text">
              <b>Need a hand?</b>
              <p>Contact your administrator for support.</p>
            </div>
          </div>

          <Link href="/profile" className="side-user">
            <span className="avatar">{initial}</span>

            <span className="user-label">
              <b>{username}</b>
              <small>Account settings</small>
            </span>

            <ChevronDown size={16} />
          </Link>

          <button
            onClick={logout}
            className="side-logout"
          >
            <LogOut size={17} />
            <span className="logout-label">Sign out</span>
          </button>

        </div>
      </aside>

      <div className="app-body">

        {/* Corrected top navigation */}
        <header className="topbar">

          <div className="top-left">

            <button
              className="menu-button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={15} />
              <b>{titles[section] || 'Workspace'}</b>
            </div>

          </div>

          <div className="top-actions">

            <Link
              href="/notifications"
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </Link>

            <Link href="/profile" className="top-profile">
              <span className="avatar small">{initial}</span>
              <span className="top-username">{username}</span>
              <ChevronDown size={15} />
            </Link>

          </div>

        </header>

        <main className="content">
          <div className="content-inner">
            {children}
          </div>
        </main>

        <footer className="app-footer">
          <span>© {year} MEDIGUARD AI</span>
          <span>Intelligent Healthcare Inventory</span>
        </footer>

      </div>
    </div>
  )
}