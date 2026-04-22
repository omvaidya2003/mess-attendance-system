'use client'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { formatCurrency, formatMonth } from '@/lib/utils'
import Link from 'next/link'

interface ReportRow {
  customerId: string; name: string; phone: string; roomNo?: string
  mealPlan: 'FULL' | 'HALF'; totalDays: number; attendedDays: number
  absentDays: number; attendancePercent: number; monthlyFee: number
  totalPaid: number; balance: number
  payments: { id: string; amount: number; paymentMode: string; paidAt: string }[]
}

interface ReportData { month: string; totalDays: number; report: ReportRow[] }

export default function ReportsPage() {
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'name' | 'attendance' | 'balance'>('name')

  useEffect(() => {
    setLoading(true)
    fetch(`/api/reports?month=${month}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [month])

  const sorted = data ? [...data.report].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name)
    if (sortBy === 'attendance') return b.attendancePercent - a.attendancePercent
    return a.balance - b.balance // most debt first
  }) : []

  const totalExpected = data?.report.reduce((s, r) => s + r.monthlyFee, 0) ?? 0
  const totalCollected = data?.report.reduce((s, r) => s + r.totalPaid, 0) ?? 0
  const totalDebt = data?.report.reduce((s, r) => s + Math.max(0, -r.balance), 0) ?? 0
  const debtors = data?.report.filter(r => r.balance < 0).length ?? 0
  const fullyPaid = data?.report.filter(r => r.balance >= 0).length ?? 0

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Monthly Report</div>
          <div className="header-subtitle">{data ? `${data.report.length} customers · ${data.totalDays} days` : '—'}</div>
        </div>
        <div className="header-right">
          <input type="month" className="form-input" style={{ width: 'auto' }} value={month} onChange={e => setMonth(e.target.value)} />
        </div>
      </header>

      <div className="page-content">
        {/* Summary Stats */}
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card blue">
            <div className="stat-icon">🗓</div>
            <div className="stat-label">Report Month</div>
            <div className="stat-value" style={{ fontSize: 18 }}>{formatMonth(month)}</div>
            <div className="stat-change">{data?.totalDays ?? 0} days</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-label">Fully Paid</div>
            <div className="stat-value">{fullyPaid}</div>
            <div className="stat-change">customers</div>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">⚠️</div>
            <div className="stat-label">With Debt</div>
            <div className="stat-value">{debtors}</div>
            <div className="stat-change">{formatCurrency(totalDebt)} outstanding</div>
          </div>
          <div className="stat-card yellow">
            <div className="stat-icon">💰</div>
            <div className="stat-label">Collection Rate</div>
            <div className="stat-value" style={{ fontSize: 22 }}>
              {totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0}%
            </div>
            <div className="stat-change">{formatCurrency(totalCollected)} / {formatCurrency(totalExpected)}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 0 }}>
          {/* Sort controls */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Sort by:</span>
            {(['name', 'attendance', 'balance'] as const).map(s => (
              <button key={s} className={`btn btn-sm ${sortBy === s ? 'btn-primary' : 'btn-secondary'}`} style={{ textTransform: 'capitalize' }} onClick={() => setSortBy(s)}>
                {s === 'name' ? '🔤 Name' : s === 'attendance' ? '📊 Attendance' : '💳 Balance'}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : sorted.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <div className="empty-title">No data for this month</div>
              <div className="empty-text">Add customers and mark attendance to generate reports</div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Plan</th>
                    <th>Attendance</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Fee</th>
                    <th>Paid</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map(r => {
                    const pct = r.attendancePercent
                    const barColor = pct >= 75 ? 'progress-green' : pct >= 50 ? 'progress-yellow' : 'progress-red'
                    return (
                      <tr key={r.customerId}>
                        <td>
                          <Link href={`/customers/${r.customerId}`}>
                            <span style={{ fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}>{r.name}</span>
                          </Link>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.phone}</div>
                          {r.roomNo && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Room {r.roomNo}</div>}
                        </td>
                        <td>
                          <span className={`chip chip-${r.mealPlan.toLowerCase()}`}>{r.mealPlan === 'FULL' ? '🌅🌇 Full' : '🌅 Half'}</span>
                        </td>
                        <td style={{ minWidth: 130 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="progress-bar-track" style={{ flex: 1 }}>
                              <div className={`progress-bar-fill ${barColor}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 700, width: 36, textAlign: 'right' }}>{pct}%</span>
                          </div>
                        </td>
                        <td><span className="badge badge-green">{r.attendedDays}d</span></td>
                        <td><span className="badge badge-red">{r.absentDays}d</span></td>
                        <td style={{ fontWeight: 600 }}>{formatCurrency(r.monthlyFee)}</td>
                        <td style={{ color: 'var(--success)', fontWeight: 600 }}>{formatCurrency(r.totalPaid)}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: r.balance >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {r.balance >= 0 ? '+' : ''}{formatCurrency(r.balance)}
                          </span>
                          {r.balance < 0 && <div style={{ fontSize: 11, color: 'var(--danger)' }}>⚠️ Pending</div>}
                          {r.balance > 0 && <div style={{ fontSize: 11, color: 'var(--success)' }}>✅ Overpaid</div>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer totals */}
          {!loading && sorted.length > 0 && (
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 32 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Expected</div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{formatCurrency(totalExpected)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Collected</div>
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--success)' }}>{formatCurrency(totalCollected)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Outstanding Debt</div>
                <div style={{ fontWeight: 700, fontSize: 16, color: totalDebt > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(totalDebt)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
