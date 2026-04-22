'use client'
import { useEffect, useState } from 'react'
import { formatCurrency, formatMonth } from '@/lib/utils'
import Link from 'next/link'

interface DashboardStats {
  activeCustomers: number
  todayPresent: number
  todayAbsent: number
  totalExpected: number
  totalCollected: number
  totalPending: number
  currentMonth: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Dashboard</div>
          <div className="header-subtitle">{today}</div>
        </div>
        <div className="header-right">
          <Link href="/attendance">
            <button id="dash-mark-attendance" className="btn btn-primary">
              ✅ Mark Attendance
            </button>
          </Link>
        </div>
      </header>

      <div className="page-content">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" />
            <span>Loading dashboard…</span>
          </div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="stats-grid">
              <div className="stat-card blue">
                <div className="stat-icon">👥</div>
                <div className="stat-label">Active Customers</div>
                <div className="stat-value">{stats?.activeCustomers ?? 0}</div>
                <div className="stat-change">Currently enrolled</div>
              </div>

              <div className="stat-card green">
                <div className="stat-icon">✅</div>
                <div className="stat-label">Present Today</div>
                <div className="stat-value">{stats?.todayPresent ?? 0}</div>
                <div className="stat-change">
                  {stats ? `${Math.round((stats.todayPresent / (stats.activeCustomers || 1)) * 100)}% attendance` : '—'}
                </div>
              </div>

              <div className="stat-card red">
                <div className="stat-icon">❌</div>
                <div className="stat-label">Absent Today</div>
                <div className="stat-value">{stats?.todayAbsent ?? 0}</div>
                <div className="stat-change">Not marked yet or absent</div>
              </div>

              <div className="stat-card yellow">
                <div className="stat-icon">💰</div>
                <div className="stat-label">Pending Payments</div>
                <div className="stat-value" style={{ fontSize: stats && stats.totalPending > 0 ? 22 : 28 }}>
                  {formatCurrency(stats?.totalPending ?? 0)}
                </div>
                <div className="stat-change">{stats ? formatMonth(stats.currentMonth) : '—'}</div>
              </div>
            </div>

            {/* Monthly Payment Summary */}
            <div className="dashboard-bottom-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">💳 Monthly Collections</div>
                    <div className="card-subtitle">{stats ? formatMonth(stats.currentMonth) : '—'}</div>
                  </div>
                  <Link href="/payments">
                    <button className="btn btn-secondary btn-sm">View All</button>
                  </Link>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Collected</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(stats?.totalCollected ?? 0)}</span>
                    </div>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill progress-green"
                        style={{ width: `${stats ? Math.min(100, (stats.totalCollected / (stats.totalExpected || 1)) * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Expected Total</span>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{formatCurrency(stats?.totalExpected ?? 0)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Still Pending</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: stats && stats.totalPending > 0 ? 'var(--warning)' : 'var(--success)' }}>
                      {formatCurrency(stats?.totalPending ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">📊 Today's Attendance</div>
                    <div className="card-subtitle">Morning &amp; Evening meals</div>
                  </div>
                  <Link href="/attendance">
                    <button className="btn btn-secondary btn-sm">Mark Now</button>
                  </Link>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Present</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--success)' }}>
                        {stats?.todayPresent ?? 0} / {stats?.activeCustomers ?? 0}
                      </span>
                    </div>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill progress-green"
                        style={{ width: `${stats ? Math.round((stats.todayPresent / (stats.activeCustomers || 1)) * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ flex: 1, background: 'var(--success-bg)', borderRadius: 'var(--radius)', padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--success)' }}>{stats?.todayPresent ?? 0}</div>
                      <div style={{ fontSize: 12, color: 'var(--success)', opacity: 0.8 }}>Present</div>
                    </div>
                    <div style={{ flex: 1, background: 'var(--danger-bg)', borderRadius: 'var(--radius)', padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--danger)' }}>{stats?.todayAbsent ?? 0}</div>
                      <div style={{ fontSize: 12, color: 'var(--danger)', opacity: 0.8 }}>Absent</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card" style={{ marginTop: 20 }}>
              <div className="card-title" style={{ marginBottom: 16 }}>⚡ Quick Actions</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link href="/customers/new">
                  <button id="dash-add-customer" className="btn btn-secondary">👤 Add Customer</button>
                </Link>
                <Link href="/attendance">
                  <button id="dash-attendance" className="btn btn-secondary">✅ Mark Attendance</button>
                </Link>
                <Link href="/payments">
                  <button id="dash-add-payment" className="btn btn-secondary">💳 Record Payment</button>
                </Link>
                <Link href="/reports">
                  <button id="dash-reports" className="btn btn-secondary">📋 Monthly Report</button>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
