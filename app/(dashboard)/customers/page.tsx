'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MEAL_PLAN_LABELS } from '@/lib/utils'
import { useToast } from '@/components/ToastProvider'

interface Customer {
  id: string; name: string; phone: string; email?: string
  address?: string; flatNo?: string; mealPlan: 'FULL' | 'HALF'; isActive: boolean; startDate: string; joinedAt: string
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('true')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const toast = useToast()

  async function loadCustomers() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (activeFilter !== 'all') params.set('active', activeFilter)
    const res = await fetch(`/api/customers?${params}`)
    const data = await res.json()
    setCustomers(data)
    setLoading(false)
  }

  useEffect(() => { loadCustomers() }, [search, activeFilter])

  async function toggleActive(id: string, isActive: boolean) {
    await fetch(`/api/customers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    })
    toast(`Customer ${isActive ? 'deactivated' : 'activated'}`)
    loadCustomers()
  }

  async function deleteCustomer(id: string) {
    await fetch(`/api/customers/${id}`, { method: 'DELETE' })
    setDeleteConfirm(null)
    toast('Customer deleted', 'error')
    loadCustomers()
  }

  return (
    <>
      <header className="header">
        <div>
          <div className="header-title">Customers</div>
          <div className="header-subtitle">{customers.length} customer{customers.length !== 1 ? 's' : ''} found</div>
        </div>
        <div className="header-right">
          <Link href="/customers/new">
            <button id="add-customer-btn" className="btn btn-primary">+ Add Customer</button>
          </Link>
        </div>
      </header>

      <div className="page-content">
        <div className="filter-bar">
          <div className="search-input-wrap">
            <span className="search-icon">🔍</span>
            <input
              id="customer-search"
              type="text"
              className="form-input search-input"
              placeholder="Search by name, phone or room…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select id="active-filter" className="form-select" style={{ width: 160 }} value={activeFilter} onChange={e => setActiveFilter(e.target.value)}>
            <option value="true">Active Only</option>
            <option value="false">Inactive</option>
            <option value="all">All Customers</option>
          </select>
        </div>

        <div className="card" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : customers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <div className="empty-title">No customers found</div>
              <div className="empty-text">Try adjusting filters or add a new customer</div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>Meal Plan</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/customers/${c.id}`}>
                          <span style={{ fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}>{c.name}</span>
                        </Link>
                        {c.email && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>}
                      </td>
                      <td style={{ fontFamily: 'monospace' }}>{c.phone}</td>
                      <td>
                        {c.address ? (
                          <>
                            <div>{c.address}</div>
                            {c.flatNo && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Flat: {c.flatNo}</div>}
                          </>
                        ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        <span className={`chip chip-${c.mealPlan.toLowerCase()}`}>
                          {c.mealPlan === 'FULL' ? '🌅🌇 Full' : '🌅 Half'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${c.isActive ? 'green' : 'gray'}`}>
                          {c.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        {new Date(c.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link href={`/customers/${c.id}`}>
                            <button className="btn btn-ghost btn-sm btn-icon" title="View">👁</button>
                          </Link>
                          <button
                            className={`btn btn-sm ${c.isActive ? 'btn-secondary' : 'btn-success'}`}
                            onClick={() => toggleActive(c.id, c.isActive)}
                            title={c.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {c.isActive ? '⏸' : '▶'}
                          </button>
                          <button
                            className="btn btn-danger btn-sm btn-icon"
                            onClick={() => setDeleteConfirm(c.id)}
                            title="Delete"
                          >
                            🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">🗑 Delete Customer</div>
            <div className="modal-subtitle">
              This will permanently delete the customer and all their attendance and payment records. This cannot be undone.
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => deleteCustomer(deleteConfirm)}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
