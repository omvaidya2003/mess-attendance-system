'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency, formatMonth, getMonthlyFee, calculateExpiryDate, MEAL_PLAN_PRICES, PAYMENT_MODE_LABELS } from '@/lib/utils'
import { useToast } from '@/components/ToastProvider'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isFuture, isToday } from 'date-fns'

interface Customer {
  id: string; name: string; phone: string; email?: string; address?: string; flatNo?: string; startDate: string;
  mealPlan: 'FULL' | 'HALF'; halfMealType?: string; isActive: boolean; joinedAt: string
  attendances: { id: string; date: string; mealType: string; isPresent: boolean }[]
  payments: { id: string; month: string; amount: number; paymentMode: string; note?: string; paidAt: string }[]
}

export default function CustomerDetailPage() {
  const { id } = useParams() as { id: string }
  const router = useRouter()
  const toast = useToast()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', flatNo: '', startDate: '', mealPlan: 'FULL', halfMealType: 'MORNING' })
  const [saving, setSaving] = useState(false)
  const [payModal, setPayModal] = useState(false)
  const [payForm, setPayForm] = useState({ month: format(new Date(), 'yyyy-MM'), amount: '', paymentMode: 'CASH', note: '' })
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  
  // Attendance edit state
  const [attEditDate, setAttEditDate] = useState<Date | null>(null)
  const [attForm, setAttForm] = useState({ morning: false, evening: false })

  async function load() {
    const res = await fetch(`/api/customers/${id}`)
    if (!res.ok) { router.push('/customers'); return }
    const data = await res.json()
    setCustomer(data)
    setForm({ name: data.name, phone: data.phone, email: data.email || '', address: data.address || '', flatNo: data.flatNo || '', startDate: data.startDate ? data.startDate.split('T')[0] : '', mealPlan: data.mealPlan, halfMealType: data.halfMealType || 'MORNING' })
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await fetch(`/api/customers/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setSaving(false)
    setEditMode(false)
    toast('Customer updated!')
    load()
  }

  async function savePayment(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/payments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payForm, customerId: id, amount: Number(payForm.amount) }),
    })
    if (res.ok) { toast('Payment recorded!'); setPayModal(false); setPayForm(f => ({ ...f, amount: '', note: '' })); load() }
    else toast('Failed to record payment', 'error')
  }

  async function deletePayment(payId: string) {
    await fetch(`/api/payments?id=${payId}`, { method: 'DELETE' })
    toast('Payment removed', 'error')
    load()
  }

  async function saveAttendance() {
    if (!customer || !attEditDate) return
    setSaving(true)
    const records = []
    if (customer.mealPlan === 'FULL' || customer.halfMealType === 'MORNING') {
      records.push({ customerId: customer.id, mealType: 'MORNING', isPresent: attForm.morning })
    }
    if (customer.mealPlan === 'FULL' || customer.halfMealType === 'EVENING') {
      records.push({ customerId: customer.id, mealType: 'EVENING', isPresent: attForm.evening })
    }
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: format(attEditDate, 'yyyy-MM-dd'), records })
    })
    setSaving(false)
    if (res.ok) {
      setAttEditDate(null)
      toast('Attendance saved!')
      load()
    } else {
      toast('Failed to save attendance', 'error')
    }
  }

  if (loading) return <div className="loading-overlay" style={{ minHeight: '100vh' }}><div className="spinner" /></div>
  if (!customer) return null

  // Build calendar for selected month
  const [yr, mo] = selectedMonth.split('-').map(Number)
  const monthStart = startOfMonth(new Date(yr, mo - 1))
  const monthEnd = endOfMonth(new Date(yr, mo - 1))
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Build attendance map for selected month
  const attMap = new Map<string, { morning: boolean; evening: boolean }>()
  for (const a of customer.attendances) {
    const dk = format(new Date(a.date), 'yyyy-MM-dd')
    if (!dk.startsWith(selectedMonth)) continue
    const entry = attMap.get(dk) || { morning: false, evening: false }
    if (a.mealType === 'MORNING') entry.morning = a.isPresent
    if (a.mealType === 'EVENING') entry.evening = a.isPresent
    attMap.set(dk, entry)
  }

  let attendedDays = 0
  for (const meals of Array.from(attMap.values())) { if (meals.morning || meals.evening) attendedDays++ }
  const totalDays = days.length
  const absentDays = totalDays - attendedDays
  const monthlyFee = getMonthlyFee(customer.mealPlan)
  const monthPayments = customer.payments.filter(p => p.month === selectedMonth)
  const totalPaid = monthPayments.reduce((s, p) => s + p.amount, 0)
  const balance = totalPaid - monthlyFee
  
  const expiryDate = calculateExpiryDate(customer.startDate, customer.attendances, customer.mealPlan)

  const calWeekDays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const firstDow = monthStart.getDay()

  return (
    <>
      <header className="header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className="header-title">{customer.name}</div>
          <div className="header-subtitle">{customer.phone} · Address: {customer.address || '—'} {customer.flatNo ? `(Flat ${customer.flatNo})` : ''}</div>
        </div>
        <div className="header-right" style={{ flexWrap: 'wrap' }}>
          <span className={`badge badge-${customer.isActive ? 'green' : 'gray'}`}>{customer.isActive ? 'Active' : 'Inactive'}</span>
          <button id="customer-edit-btn" className="btn btn-secondary btn-sm" onClick={() => setEditMode(true)}>✏️ Edit</button>
          <button id="customer-pay-btn" className="btn btn-primary btn-sm" onClick={() => setPayModal(true)}>💰 Add Payment</button>
          <Link href="/customers"><button className="btn btn-ghost btn-sm">← Back</button></Link>
        </div>
      </header>

      <div className="page-content">
        <div className="customer-detail-grid" style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>
          {/* Left — Info + Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>👤 Customer Info</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[['Name', customer.name],['Phone', customer.phone],['Email', customer.email || '—'],['Address', customer.address || '—'],['Flat No', customer.flatNo || '—'],['Start Date', new Date(customer.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })], ['End/Expiry Date', expiryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })]].map(([k,v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                    <span style={{ fontWeight: k.includes('Expiry') ? 800 : 600, color: k.includes('Expiry') ? 'var(--warning)' : 'inherit' }}>{v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Meal Plan</span>
                  <span className={`chip chip-${customer.mealPlan.toLowerCase()}`}>{customer.mealPlan === 'FULL' ? '🌅🌇 Full' : '🌅 Half'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Monthly Fee</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(monthlyFee)}</span>
                </div>
              </div>
            </div>

            {/* Month selector + stats */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div className="card-title">📅 Month</div>
                <input type="month" className="form-input" style={{ width: 'auto' }} value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                <div style={{ background: 'var(--success-bg)', borderRadius: 'var(--radius)', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--success)' }}>{attendedDays}</div>
                  <div style={{ fontSize: 11, color: 'var(--success)', opacity: 0.8 }}>Days Present</div>
                </div>
                <div style={{ background: 'var(--danger-bg)', borderRadius: 'var(--radius)', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)' }}>{absentDays}</div>
                  <div style={{ fontSize: 11, color: 'var(--danger)', opacity: 0.8 }}>Days Absent</div>
                </div>
              </div>
              <div className="progress-bar-track" style={{ marginBottom: 8 }}>
                <div className={`progress-bar-fill ${attendedDays/totalDays >= 0.75 ? 'progress-green' : attendedDays/totalDays >= 0.5 ? 'progress-yellow' : 'progress-red'}`} style={{ width: `${Math.round((attendedDays/totalDays)*100)}%` }} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', textAlign: 'right' }}>{Math.round((attendedDays/totalDays)*100)}% attendance</div>
            </div>

            {/* Payment summary */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div className="card-title">💳 Payments ({formatMonth(selectedMonth)})</div>
                <button className="btn btn-primary btn-sm" onClick={() => { setPayForm(f => ({ ...f, month: selectedMonth })); setPayModal(true) }}>+ Add</button>
              </div>
              {monthPayments.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>No payments this month</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {monthPayments.map(p => (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(p.amount)}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{PAYMENT_MODE_LABELS[p.paymentMode as keyof typeof PAYMENT_MODE_LABELS]} · {new Date(p.paidAt).toLocaleDateString('en-IN')}</div>
                        {p.note && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{p.note}</div>}
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => deletePayment(p.id)} title="Remove">🗑</button>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Paid</span>
                <span style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(totalPaid)}</span>
              </div>
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{balance >= 0 ? 'Overpaid' : 'Pending'}</span>
                <span style={{ fontWeight: 700, color: balance >= 0 ? 'var(--success)' : 'var(--warning)' }}>{formatCurrency(Math.abs(balance))}</span>
              </div>
            </div>
          </div>

          {/* Right — Calendar */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 4 }}>📆 Attendance Calendar — {formatMonth(selectedMonth)}</div>
            <div className="card-subtitle" style={{ marginBottom: 20 }}>
              ✅ Present if at least 1 meal eaten that day · ❌ Absent if both meals missed
            </div>
            <div className="attendance-calendar" style={{ marginBottom: 8 }}>
              {calWeekDays.map(d => <div key={d} className="cal-header-day">{d}</div>)}
              {Array.from({ length: firstDow }).map((_, i) => <div key={`pad-${i}`} />)}
              {days.map(day => {
                const dk = format(day, 'yyyy-MM-dd')
                const startStr = customer.startDate.split('T')[0]
                const expStr = format(expiryDate, 'yyyy-MM-dd')
                const todayStr = format(new Date(), 'yyyy-MM-dd')

                const outOfRange = dk < startStr || dk > expStr
                const isFut = dk > todayStr
                
                const meals = attMap.get(dk)
                const attended = meals ? (meals.morning || meals.evening) : false
                const todayClass = dk === todayStr ? ' today' : ''
                
                let cls = 'future' // gray/without color
                let isClickable = false
                let title = ''

                if (outOfRange) {
                  title = dk < startStr ? 'Before Joining Date' : 'After Expiry Date'
                } else if (isFut) {
                  title = 'Future'
                } else {
                  isClickable = true
                  title = meals ? (attended ? 'Present' : 'Absent') : 'Click to mark attendance'
                  if (meals) cls = attended ? 'attended' : 'absent'
                  else cls = 'absent' // Unmarked within valid past range defaults to absent visual
                }

                return (
                  <div 
                    key={dk} 
                    className={`cal-day ${cls}${todayClass}`} 
                    title={title}
                    style={isClickable ? { cursor: 'pointer', outline: attEditDate?.toISOString() === day.toISOString() ? '2px solid var(--accent)' : 'none' } : { opacity: outOfRange ? 0.3 : 1 }}
                    onClick={() => {
                      if (!isClickable) return
                      setAttEditDate(day)
                      setAttForm({ morning: meals?.morning || false, evening: meals?.evening || false })
                    }}
                  >
                    {day.getDate()}
                  </div>
                )
              })}
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
              {[['var(--success-bg)', 'rgba(34,197,94,0.3)', 'var(--success)', '✅ Present'],
                ['var(--danger-bg)', 'rgba(239,68,68,0.2)', 'var(--danger)', '❌ Absent'],
                ['var(--bg-hover)', 'var(--border)', 'var(--text-muted)', '⬜ Future']].map(([bg, border, color, label]) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <div style={{ width: 16, height: 16, background: bg, border: `1px solid ${border}`, borderRadius: 4 }} />
                  <span style={{ color }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editMode && (
        <div className="modal-overlay" onClick={() => setEditMode(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">✏️ Edit Customer</div>
            <form onSubmit={saveEdit}>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} required /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} required /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} /></div>
                <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" value={form.startDate} onChange={e => setForm(f => ({...f, startDate: e.target.value}))} required /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address} onChange={e => setForm(f => ({...f, address: e.target.value}))} /></div>
                <div className="form-group"><label className="form-label">Flat No.</label><input className="form-input" value={form.flatNo} onChange={e => setForm(f => ({...f, flatNo: e.target.value}))} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Meal Plan</label>
                <select className="form-select" value={form.mealPlan} onChange={e => setForm(f => ({...f, mealPlan: e.target.value}))}>
                  <option value="FULL">🌅🌇 Full Plan — ₹3,000/month</option>
                  <option value="HALF">🌅 Half Plan — ₹1,800/month</option>
                </select>
              </div>
              {form.mealPlan === 'HALF' && (
                <div className="form-group">
                  <label className="form-label">Half Meal</label>
                  <select className="form-select" value={form.halfMealType} onChange={e => setForm(f => ({...f, halfMealType: e.target.value}))}>
                    <option value="MORNING">🌅 Morning</option>
                    <option value="EVENING">🌇 Evening</option>
                  </select>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payModal && (
        <div className="modal-overlay" onClick={() => setPayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">💰 Record Payment</div>
            <div className="modal-subtitle">Adding payment for {customer.name}</div>
            <form onSubmit={savePayment}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Month</label>
                  <input type="month" className="form-input" value={payForm.month} onChange={e => setPayForm(f => ({...f, month: e.target.value}))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (₹)</label>
                  <input type="number" className="form-input" placeholder={`${monthlyFee}`} value={payForm.amount} onChange={e => setPayForm(f => ({...f, amount: e.target.value}))} required min={1} />
                  <div className="form-hint">Monthly fee: {formatCurrency(monthlyFee)}</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Mode</label>
                <select className="form-select" value={payForm.paymentMode} onChange={e => setPayForm(f => ({...f, paymentMode: e.target.value}))}>
                  <option value="CASH">💵 Cash</option>
                  <option value="UPI">📱 UPI</option>
                  <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Note (optional)</label>
                <input className="form-input" placeholder="e.g. Partial payment" value={payForm.note} onChange={e => setPayForm(f => ({...f, note: e.target.value}))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">✓ Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Edit Modal */}
      {attEditDate && (
        <div className="modal-overlay" onClick={() => setAttEditDate(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">📝 Mark Attendance</div>
            <div className="modal-subtitle">{format(attEditDate, 'dd MMMM yyyy')}</div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
              {(customer.mealPlan === 'FULL' || customer.halfMealType === 'MORNING') && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={attForm.morning} onChange={e => setAttForm(f => ({ ...f, morning: e.target.checked }))} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />
                  <span style={{ fontSize: 16, fontWeight: 500 }}>🌅 Morning Meal</span>
                </label>
              )}
              {(customer.mealPlan === 'FULL' || customer.halfMealType === 'EVENING') && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={attForm.evening} onChange={e => setAttForm(f => ({ ...f, evening: e.target.checked }))} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />
                  <span style={{ fontSize: 16, fontWeight: 500 }}>🌇 Evening Meal</span>
                </label>
              )}
            </div>

            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setAttEditDate(null)}>Cancel</button>
              <button type="button" className="btn btn-primary" disabled={saving} onClick={saveAttendance}>
                {saving ? 'Saving...' : '✓ Save Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
