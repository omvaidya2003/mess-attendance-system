'use client'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { formatCurrency, formatMonth, PAYMENT_MODE_LABELS } from '@/lib/utils'
import { useToast } from '@/components/ToastProvider'

interface Customer { id: string; name: string; phone: string; mealPlan: string }
interface Payment {
  id: string; month: string; amount: number; paymentMode: string; note?: string; paidAt: string
  customer: { id: string; name: string; phone: string; mealPlan: string }
}

export default function PaymentsPage() {
  const toast = useToast()
  const [payments, setPayments] = useState<Payment[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ customerId: '', month: format(new Date(), 'yyyy-MM'), amount: '', paymentMode: 'CASH', note: '' })
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  async function loadPayments() {
    setLoading(true)
    const res = await fetch(`/api/payments?month=${month}`)
    setPayments(await res.json())
    setLoading(false)
  }

  async function loadCustomers() {
    const res = await fetch('/api/customers?active=true')
    setCustomers(await res.json())
  }

  useEffect(() => { loadCustomers() }, [])
  useEffect(() => { loadPayments() }, [month])

  async function savePayment(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/payments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    })
    setSaving(false)
    if (res.ok) { toast('Payment recorded!'); setShowModal(false); setForm(f => ({ ...f, customerId: '', amount: '', note: '' })); loadPayments() }
    else toast('Failed to record payment', 'error')
  }

  async function deletePayment(id: string) {
    await fetch(`/api/payments?id=${id}`, { method: 'DELETE' })
    setDeleteId(null)
    toast('Payment removed', 'error')
    loadPayments()
  }

  const totalCollected = payments.reduce((s, p) => s + p.amount, 0)

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Payments</div>
          <div className="header-subtitle">{formatMonth(month)} · {payments.length} records</div>
        </div>
        <div className="header-right">
          <input type="month" className="form-input" style={{ width: 'auto' }} value={month} onChange={e => setMonth(e.target.value)} />
          <button id="add-payment-btn" className="btn btn-primary" onClick={() => { setForm(f => ({ ...f, month })); setShowModal(true) }}>
            + Record Payment
          </button>
        </div>
      </header>

      <div className="page-content">
        {/* Summary bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
          <div className="stat-card green">
            <div className="stat-label">Total Collected</div>
            <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(totalCollected)}</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-label">Transactions</div>
            <div className="stat-value">{payments.length}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : payments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💳</div>
              <div className="empty-title">No payments for {formatMonth(month)}</div>
              <div className="empty-text">Record your first payment to get started</div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Month</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Date</th>
                    <th>Note</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.customer.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.customer.phone}</div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{formatMonth(p.month)}</td>
                      <td><span style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(p.amount)}</span></td>
                      <td><span className="badge badge-blue">{PAYMENT_MODE_LABELS[p.paymentMode as keyof typeof PAYMENT_MODE_LABELS]}</span></td>
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{new Date(p.paidAt).toLocaleDateString('en-IN')}</td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{p.note || '—'}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteId(p.id)} title="Delete">🗑</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Payment Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">💰 Record Payment</div>
            <div className="modal-subtitle">Enter payment details below</div>
            <form onSubmit={savePayment}>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select className="form-select" value={form.customerId} onChange={e => setForm(f => ({ ...f, customerId: e.target.value }))} required>
                  <option value="">Select customer…</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Month *</label>
                  <input type="month" className="form-input" value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (₹) *</label>
                  <input type="number" className="form-input" placeholder="3000" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min={1} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Mode</label>
                <select className="form-select" value={form.paymentMode} onChange={e => setForm(f => ({ ...f, paymentMode: e.target.value }))}>
                  <option value="CASH">💵 Cash</option>
                  <option value="UPI">📱 UPI</option>
                  <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Note (optional)</label>
                <input className="form-input" placeholder="e.g. Partial payment for April" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="save-payment-btn" type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : '✓ Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">🗑 Delete Payment</div>
            <div className="modal-subtitle">This payment record will be permanently removed.</div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => deletePayment(deleteId)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
