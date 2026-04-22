'use client'
import { useEffect, useState, useCallback } from 'react'
import { format, addDays, subDays, isToday } from 'date-fns'
import { useToast } from '@/components/ToastProvider'

interface CustomerRow {
  id: string; name: string; phone: string; roomNo?: string
  mealPlan: 'FULL' | 'HALF'; halfMealType?: string
  morningPresent: boolean | null; eveningPresent: boolean | null
}

export default function AttendancePage() {
  const toast = useToast()
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [rows, setRows] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setDirty(false)
    const res = await fetch(`/api/attendance?date=${date}`)
    const data = await res.json()
    setRows(data.customers || [])
    setLoading(false)
  }, [date])

  useEffect(() => { load() }, [load])

  function toggle(customerId: string, meal: 'morning' | 'evening') {
    setRows(prev => prev.map(r => {
      if (r.id !== customerId) return r
      if (meal === 'morning') return { ...r, morningPresent: !(r.morningPresent) }
      return { ...r, eveningPresent: !(r.eveningPresent) }
    }))
    setDirty(true)
  }

  function markAll(present: boolean) {
    setRows(prev => prev.map(r => {
      const canMorning = r.mealPlan === 'FULL' || r.halfMealType === 'MORNING'
      const canEvening = r.mealPlan === 'FULL' || r.halfMealType === 'EVENING'
      return {
        ...r,
        morningPresent: canMorning ? present : r.morningPresent,
        eveningPresent: canEvening ? present : r.eveningPresent,
      }
    }))
    setDirty(true)
  }

  async function save() {
    setSaving(true)
    const records: { customerId: string; mealType: string; isPresent: boolean }[] = []
    for (const r of rows) {
      const canMorning = r.mealPlan === 'FULL' || r.halfMealType === 'MORNING'
      const canEvening = r.mealPlan === 'FULL' || r.halfMealType === 'EVENING'
      if (canMorning) records.push({ customerId: r.id, mealType: 'MORNING', isPresent: r.morningPresent ?? false })
      if (canEvening) records.push({ customerId: r.id, mealType: 'EVENING', isPresent: r.eveningPresent ?? false })
    }
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, records }),
    })
    setSaving(false)
    if (res.ok) { toast('Attendance saved!'); setDirty(false) }
    else toast('Failed to save attendance', 'error')
  }

  const presentCount = rows.filter(r => r.morningPresent || r.eveningPresent).length
  const dateLabel = isToday(new Date(date + 'T00:00:00')) ? 'Today' : new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Attendance — {dateLabel}</div>
          <div className="header-subtitle">{presentCount} of {rows.length} present</div>
        </div>
        <div className="header-right">
          <div className="date-nav">
            <button id="att-prev-day" className="btn btn-secondary btn-sm btn-icon" onClick={() => setDate(format(subDays(new Date(date + 'T00:00:00'), 1), 'yyyy-MM-dd'))}>←</button>
            <input
              id="att-date-picker"
              type="date"
              className="date-display"
              style={{ cursor: 'pointer' }}
              value={date}
              onChange={e => setDate(e.target.value)}
            />
            <button id="att-next-day" className="btn btn-secondary btn-sm btn-icon" onClick={() => setDate(format(addDays(new Date(date + 'T00:00:00'), 1), 'yyyy-MM-dd'))}>→</button>
          </div>
          {dirty && (
            <button id="att-save-btn" className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving…</> : '💾 Save'}
            </button>
          )}
        </div>
      </header>

      <div className="page-content">
        {/* Bulk actions */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Bulk:</span>
          <button id="att-mark-all-present" className="btn btn-success btn-sm" onClick={() => markAll(true)}>✅ Mark All Present</button>
          <button id="att-mark-all-absent" className="btn btn-danger btn-sm" onClick={() => markAll(false)}>❌ Mark All Absent</button>
          {dirty && <span className="badge badge-yellow">● Unsaved changes</span>}
        </div>

        <div className="card" style={{ padding: 0 }}>
          {/* Table Header */}
          <div className="attendance-row header">
            <div>Customer</div>
            <div>🌅 Morning</div>
            <div>🌇 Evening</div>
            <div>Day Status</div>
          </div>

          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : rows.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <div className="empty-title">No active customers</div>
              <div className="empty-text">Add customers to start marking attendance</div>
            </div>
          ) : (
            <div className="attendance-grid">
              {rows.map(r => {
                const canMorning = r.mealPlan === 'FULL' || r.halfMealType === 'MORNING'
                const canEvening = r.mealPlan === 'FULL' || r.halfMealType === 'EVENING'
                const isPresent = (canMorning && r.morningPresent) || (canEvening && r.eveningPresent)
                return (
                  <div key={r.id} className="attendance-row">
                    {/* Customer Info */}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{r.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {r.roomNo ? `Room ${r.roomNo} · ` : ''}{r.mealPlan === 'FULL' ? 'Full Plan' : 'Half Plan'}
                      </div>
                    </div>

                    {/* Morning */}
                    <div className="attendance-meal-cell">
                      {canMorning ? (
                        <button
                          className={`meal-toggle-btn ${r.morningPresent ? 'present' : 'absent'}`}
                          onClick={() => toggle(r.id, 'morning')}
                        >
                          {r.morningPresent ? '✅ Present' : '❌ Absent'}
                        </button>
                      ) : (
                        <span className="meal-toggle-btn na">— N/A</span>
                      )}
                    </div>

                    {/* Evening */}
                    <div className="attendance-meal-cell">
                      {canEvening ? (
                        <button
                          className={`meal-toggle-btn ${r.eveningPresent ? 'present' : 'absent'}`}
                          onClick={() => toggle(r.id, 'evening')}
                        >
                          {r.eveningPresent ? '✅ Present' : '❌ Absent'}
                        </button>
                      ) : (
                        <span className="meal-toggle-btn na">— N/A</span>
                      )}
                    </div>

                    {/* Day Status */}
                    <div>
                      <span className={`badge badge-${isPresent ? 'green' : 'red'}`}>
                        {isPresent ? '✅ Attended' : '❌ Absent'}
                      </span>
                      {r.mealPlan === 'FULL' && r.morningPresent && !r.eveningPresent && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>1 meal • Day counts</div>
                      )}
                      {r.mealPlan === 'FULL' && !r.morningPresent && r.eveningPresent && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>1 meal • Day counts</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {!loading && rows.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
            <button id="att-save-bottom" className="btn btn-primary" onClick={save} disabled={saving || !dirty}>
              {saving ? 'Saving…' : dirty ? '💾 Save Attendance' : '✓ Attendance Saved'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
