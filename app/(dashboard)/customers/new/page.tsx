'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ToastProvider'
import Link from 'next/link'

export default function NewCustomerPage() {
  const router = useRouter()
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '', phone: '', email: '', address: '', flatNo: '',
    startDate: new Date().toISOString().split('T')[0],
    mealPlan: 'FULL', halfMealType: 'MORNING',
  })

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    if (res.ok) {
      toast('Customer added successfully!')
      router.push('/customers')
    } else {
      const d = await res.json()
      setError(d.error || 'Failed to create customer')
    }
  }

  const PLAN_PRICE = form.mealPlan === 'FULL' ? '₹3,000' : '₹1,800'
  const PLAN_DESC = form.mealPlan === 'FULL' ? 'Morning + Evening (60 meals/month)' : 'One meal per day (30 meals/month)'

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Add New Customer</div>
          <div className="header-subtitle">Fill in the details to enrol a new mess member</div>
        </div>
        <Link href="/customers">
          <button className="btn btn-secondary">← Back</button>
        </Link>
      </header>

      <div className="page-content">
        <div className="card" style={{ maxWidth: 640, margin: '0 auto' }}>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="nc-name">Full Name *</label>
                <input id="nc-name" className="form-input" placeholder="Rahul Sharma" value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="nc-phone">Phone Number *</label>
                <input id="nc-phone" className="form-input" placeholder="9876543210" value={form.phone} onChange={e => set('phone', e.target.value)} required maxLength={15} />
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label" htmlFor="nc-email">Email (optional)</label>
                <input id="nc-email" type="email" className="form-input" placeholder="rahul@email.com" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="nc-address">Address</label>
                <input id="nc-address" className="form-input" placeholder="Block B, Elite Heights" value={form.address} onChange={e => set('address', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="nc-flat">Flat No. (optional)</label>
                <input id="nc-flat" className="form-input" placeholder="A-104" value={form.flatNo} onChange={e => set('flatNo', e.target.value)} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label" htmlFor="nc-start">Joining Date</label>
              <input id="nc-start" type="date" className="form-input" style={{ maxWidth: 200 }} value={form.startDate} onChange={e => set('startDate', e.target.value)} required />
            </div>

            <hr className="divider" />

            <div className="form-group">
              <label className="form-label">Meal Plan *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {(['FULL', 'HALF'] as const).map(plan => (
                  <label
                    key={plan}
                    htmlFor={`plan-${plan}`}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 12,
                      padding: 16, border: `2px solid ${form.mealPlan === plan ? 'var(--accent)' : 'var(--border)'}`,
                      borderRadius: 'var(--radius-lg)', cursor: 'pointer',
                      background: form.mealPlan === plan ? 'var(--accent-light)' : 'var(--bg-input)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <input id={`plan-${plan}`} type="radio" name="mealPlan" value={plan} checked={form.mealPlan === plan} onChange={() => set('mealPlan', plan)} style={{ marginTop: 2 }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{plan === 'FULL' ? '🌅🌇 Full Plan' : '🌅 Half Plan'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {plan === 'FULL' ? 'Morning + Evening · ₹3,000/month' : '1 meal/day · ₹1,800/month'}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {form.mealPlan === 'HALF' && (
              <div className="form-group">
                <label className="form-label" htmlFor="nc-halfMeal">Which Meal?</label>
                <select id="nc-halfMeal" className="form-select" value={form.halfMealType} onChange={e => set('halfMealType', e.target.value)}>
                  <option value="MORNING">🌅 Morning</option>
                  <option value="EVENING">🌇 Evening</option>
                </select>
                <div className="form-hint">Customer only takes this meal each day.</div>
              </div>
            )}

            <div style={{ background: 'var(--accent-light)', border: '1px solid rgba(37,99,235,0.25)', borderRadius: 'var(--radius)', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Monthly Fee</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{PLAN_DESC}</div>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>{PLAN_PRICE}</div>
            </div>

            {error && <div className="form-error" style={{ marginBottom: 16, padding: '10px 14px', background: 'var(--danger-bg)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239,68,68,0.25)' }}>⚠️ {error}</div>}

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <Link href="/customers"><button type="button" className="btn btn-secondary">Cancel</button></Link>
              <button id="save-customer-btn" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving…</> : '✓ Add Customer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
