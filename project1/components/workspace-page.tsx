'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  ArrowRight,
  Boxes,
  CalendarDays,
  ClipboardList,
  Database,
  Pill,
  Plus,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

import {
  api,
  ApiError,
  type Analysis,
  type AnalyticsData,
  type Hospital,
  type Inventory,
  type Medicine,
  type Reorders,
  type Risk,
} from '@/lib/api'

import { useAuth } from './auth-provider'

/* --------------------------------------------------
   DATA HOOK
-------------------------------------------------- */

function useData<T>(path: string | null) {
  const { session, logout } = useAuth()

  const result = useSWR<T, ApiError>(
    session && path ? [path, session.token] : null,
    ([url, token]: [string, string]) =>
      api<T>(url, { token }),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  )

  useEffect(() => {
    if (result.error?.status === 401) {
      logout()
    }
  }, [result.error, logout])

  return result
}

/* --------------------------------------------------
   COMMON COMPONENTS
-------------------------------------------------- */

function Heading({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: React.ReactNode
}) {
  const [date, setDate] = useState('')

  useEffect(() => {
    setDate(
      new Date().toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    )
  }, [])

  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">MEDIGUARD AI WORKSPACE</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action || (
        <div className="heading-date">
          <CalendarDays size={15} />
          {date || 'Loading date...'}
        </div>
      )}
    </div>
  )
}

function Panel({
  title,
  subtitle,
  link,
  children,
}: {
  title: string
  subtitle?: string
  link?: { href: string; label: string }
  children: React.ReactNode
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>

        {link && (
          <Link href={link.href} className="panel-link">
            {link.label} →
          </Link>
        )}
      </div>

      {children}
    </section>
  )
}

function Empty({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Database size={20} />
      </span>
      <b>{title}</b>
      <p>{description}</p>
    </div>
  )
}

function Problem({ error }: { error?: Error }) {
  if (!error) return null

  return (
    <div className="error inline-alert" role="alert">
      {error.message}
    </div>
  )
}

function Stat({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string
  value: number | string
  sub: string
  icon: typeof Pill
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">
          <Icon size={18} />
        </span>
      </div>

      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  )
}

function Badge({ value }: { value: string }) {
  return (
    <span className={`badge ${value.toLowerCase().replaceAll(' ', '-')}`}>
      {value.replaceAll('_', ' ')}
    </span>
  )
}

function RiskRows({ risks }: { risks: Risk[] }) {
  return risks.length ? (
    <div className="risk-list">
      {risks.map((r) => (
        <div className="risk-row" key={r.inventory_id}>
          <span className="stat-icon">
            <Pill size={17} />
          </span>

          <div>
            <strong>{r.medicine}</strong>
            <p>
              {r.hospital} ·{' '}
              {r.days_remaining === null
                ? 'Consumption not recorded'
                : `${r.days_remaining} days remaining`}
              {['EXPIRED', 'EXPIRING SOON'].includes(r.expiry_status)
                ? ` · ${r.expiry_status}`
                : ''}
            </p>
          </div>

          <Badge value={r.risk_level} />
        </div>
      ))}
    </div>
  ) : (
    <Empty
      title="No alerts to show"
      description="Risk alerts will appear here when inventory has been added."
    />
  )
}

/* --------------------------------------------------
   INVENTORY TABLE
-------------------------------------------------- */

function InventoryTable({ records }: { records: Inventory[] }) {
  if (!records.length) {
    return (
      <Empty
        title="No inventory records"
        description="Add inventory to see current medicine stock."
      />
    )
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>MEDICINE</th>
            <th>HOSPITAL</th>
            <th>QUANTITY</th>
            <th>DAILY USE</th>
            <th>MINIMUM STOCK</th>
            <th>EXPIRY</th>
          </tr>
        </thead>

        <tbody>
          {records.map((r) => (
            <tr key={r.id}>
              <td><strong>{r.medicine}</strong></td>
              <td>{r.hospital}</td>
              <td>{r.quantity}</td>
              <td>{r.daily_consumption}</td>
              <td>{r.minimum_stock}</td>
              <td>{r.expiry_date || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* --------------------------------------------------
   DASHBOARD
-------------------------------------------------- */

function Dashboard() {
  const inventory = useData<Inventory[]>('/inventory')
  const medicines = useData<Medicine[]>('/medicines')
  const analytics = useData<AnalyticsData>('/analytics')
  const risks = useData<Analysis>('/stockout-analysis')

  const records = inventory.data || []
  const riskRecords = risks.data?.analysis || []

  const totalStock = records.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  )

  const lowStock = records.filter(
    (item) => Number(item.quantity) <= Number(item.minimum_stock)
  ).length

  const urgentRisks = riskRecords.filter(
    (item) => ['HIGH', 'CRITICAL'].includes(item.risk_level)
  )

  const hospitalData =
    analytics.data?.hospital_wise_analytics || []

  const loading =
    inventory.isLoading ||
    medicines.isLoading ||
    analytics.isLoading ||
    risks.isLoading

  const error =
    inventory.error ||
    medicines.error ||
    analytics.error ||
    risks.error

  return (
    <div className="dashboard-page">
      <section className="dashboard-banner">
        <div>
          <span className="eyebrow">HEALTHCARE INVENTORY INTELLIGENCE</span>
          <h1>Welcome to MEDIGUARD AI</h1>
          <p>
            Monitor medicine availability, identify stockout risks,
            and support smarter inventory decisions.
          </p>

          <div className="dashboard-banner-actions">
            <Link href="/inventory" className="primary-button">
              <Plus size={16} /> Manage inventory
            </Link>

            <Link href="/predictions" className="secondary-button">
              View predictions <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <div className="dashboard-banner-icon">
          <Activity size={64} />
        </div>
      </section>

      <Problem error={error} />

      <div className="dashboard-stats">
        <Stat
          label="Total medicines"
          value={loading ? '—' : medicines.data?.length || 0}
          sub="Registered catalogue"
          icon={Pill}
        />

        <Stat
          label="Total stock quantity"
          value={loading ? '—' : totalStock.toLocaleString()}
          sub="Across inventory records"
          icon={Boxes}
        />

        <Stat
          label="Low stock records"
          value={loading ? '—' : lowStock}
          sub="At or below minimum stock"
          icon={ClipboardList}
        />

        <Stat
          label="High / critical risks"
          value={loading ? '—' : urgentRisks.length}
          sub="Require attention"
          icon={Activity}
        />
      </div>

      <div className="dashboard-content-grid">
        <Panel
          title="Hospital stock overview"
          subtitle="Current stock quantity by hospital"
          link={{ href: '/analytics', label: 'View analytics' }}
        >
          {hospitalData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hospitalData}>
                  <CartesianGrid
                    stroke="#edf2f4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="hospital_name"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar
                    dataKey="total_stock_quantity"
                    fill="#087f83"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty
              title="No hospital data"
              description="Hospital stock information will appear here."
            />
          )}
        </Panel>

        <Panel
          title="Priority stock alerts"
          subtitle="High and critical inventory risks"
          link={{ href: '/predictions', label: 'View all' }}
        >
          <RiskRows risks={urgentRisks} />
        </Panel>
      </div>

      <Panel
        title="Recent inventory overview"
        subtitle="Current medicine availability across hospitals"
        link={{ href: '/inventory', label: 'Manage inventory' }}
      >
        <InventoryTable records={records.slice(0, 6)} />
      </Panel>

      <section className="dashboard-quick-actions">
        <div>
          <span className="eyebrow">WORKSPACE SHORTCUTS</span>
          <h2>Quick actions</h2>
          <p>Access the important tools in your inventory workspace.</p>
        </div>

        <div className="quick-action-list">
          <Link href="/medicines">
            <Pill size={19} />
            <span>Medicine catalogue</span>
            <ArrowRight size={16} />
          </Link>

          <Link href="/inventory">
            <Boxes size={19} />
            <span>Add inventory</span>
            <ArrowRight size={16} />
          </Link>

          <Link href="/predictions">
            <TrendingUp size={19} />
            <span>Stockout prediction</span>
            <ArrowRight size={16} />
          </Link>

          <Link href="/assistant">
            <Sparkles size={19} />
            <span>AI assistant</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <p className="dashboard-footnote">
        MEDIGUARD AI · Inventory insights are based on the data
        currently available from your backend.
      </p>
    </div>
  )
}

/* --------------------------------------------------
   MEDICINES
-------------------------------------------------- */

function Medicines() {
  const { session } = useAuth()

  const {
    data,
    error,
    mutate,
    isLoading,
  } = useData<Medicine[]>('/medicines')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [form, setForm] = useState(false)
  const [name, setName] = useState('')
  const [cat, setCat] = useState('General')
  const [unit, setUnit] = useState('strips')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] =
    useState<'success' | 'error'>('success')

  const medicines = data || []

  const categories = useMemo(
    () => [...new Set(medicines.map((m) => m.category))].sort(),
    [medicines]
  )

  const filtered = useMemo(
    () =>
      medicines.filter(
        (m) =>
          m.name.toLowerCase().includes(search.toLowerCase()) &&
          (!category || m.category === category)
      ),
    [medicines, search, category]
  )

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!session || !name.trim() || !cat.trim() || !unit.trim()) return

    setBusy(true)
    setMessage('')

    try {
      await api('/medicines', {
        token: session.token,
        method: 'POST',
        body: {
          name: name.trim(),
          category: cat.trim(),
          unit: unit.trim(),
        },
      })

      setName('')
      setCat('General')
      setUnit('strips')
      setForm(false)
      setMessageType('success')
      setMessage('Medicine added successfully to your catalogue.')

      await mutate()
    } catch (err) {
      setMessageType('error')
      setMessage(
        err instanceof Error ? err.message : 'Unable to add medicine.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mg-medicine-page">
      <section className="mg-medicine-hero">
        <div className="mg-medicine-hero-content">
          <span className="mg-eyebrow">
            MEDIGUARD AI / PHARMACY MANAGEMENT
          </span>

          <h1>Medicine Catalogue</h1>

          <p>
            Your centralized medicine directory.
            Manage registered medicines and organize catalogue records.
          </p>

          <div className="mg-medicine-hero-meta">
            <span><Pill size={15} /> Medicine directory</span>
            <span><Database size={15} /> Live database</span>
          </div>
        </div>

        <div className="mg-medicine-hero-art">
          <div className="mg-medicine-orbit">
            <div className="mg-medicine-pill-icon">
              <Pill size={48} />
            </div>
            <span className="mg-orbit-dot dot-one" />
            <span className="mg-orbit-dot dot-two" />
            <span className="mg-orbit-dot dot-three" />
          </div>
        </div>

        <button
          className="mg-medicine-primary"
          onClick={() => {
            setForm(!form)
            setMessage('')
          }}
        >
          <Plus size={18} />
          {form ? 'Close form' : 'Add new medicine'}
        </button>
      </section>

      <Problem error={error} />

      {message && (
        <div
          className={`mg-medicine-message ${messageType}`}
          role="status"
        >
          <span>{messageType === 'success' ? '✓' : '!'}</span>
          {message}
        </div>
      )}

      <section className="mg-medicine-metrics">
        <div className="mg-metric-card">
          <div className="mg-metric-top">
            <span className="mg-metric-icon teal">
              <Pill size={21} />
            </span>
            <span className="mg-metric-caption">CATALOGUE</span>
          </div>
          <strong>{isLoading ? '—' : medicines.length}</strong>
          <p>Total medicines</p>
          <small>Registered medicine records</small>
        </div>

        <div className="mg-metric-card">
          <div className="mg-metric-top">
            <span className="mg-metric-icon blue">
              <Boxes size={21} />
            </span>
            <span className="mg-metric-caption">CLASSIFICATION</span>
          </div>
          <strong>{isLoading ? '—' : categories.length}</strong>
          <p>Medicine categories</p>
          <small>Different medicine groups</small>
        </div>

        <div className="mg-metric-card">
          <div className="mg-metric-top">
            <span className="mg-metric-icon purple">
              <ClipboardList size={21} />
            </span>
            <span className="mg-metric-caption">FILTERED VIEW</span>
          </div>
          <strong>{isLoading ? '—' : filtered.length}</strong>
          <p>Matching records</p>
          <small>Based on your current filters</small>
        </div>
      </section>

      {form && (
        <section className="mg-medicine-form">
          <div className="mg-section-heading">
            <div className="mg-form-icon">
              <Plus size={22} />
            </div>
            <div>
              <span className="mg-eyebrow">NEW CATALOGUE ENTRY</span>
              <h2>Register a medicine</h2>
              <p>Enter the medicine details below.</p>
            </div>
          </div>

          <form onSubmit={add}>
            <div className="mg-form-grid">
              <label>
                Medicine name
                <input
                  required
                  maxLength={150}
                  placeholder="e.g. Paracetamol 500mg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label>
                Category
                <input
                  required
                  maxLength={100}
                  placeholder="e.g. Analgesic"
                  value={cat}
                  onChange={(e) => setCat(e.target.value)}
                />
              </label>

              <label>
                Stock unit
                <input
                  required
                  maxLength={50}
                  placeholder="e.g. strips"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                />
              </label>
            </div>

            <div className="mg-form-actions">
              <button className="mg-medicine-primary" disabled={busy}>
                {busy ? 'Saving medicine...' : 'Save medicine'}
              </button>

              <button
                type="button"
                className="mg-medicine-secondary"
                onClick={() => setForm(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="mg-medicine-directory">
        <div className="mg-directory-heading">
          <div>
            <span className="mg-eyebrow">PHARMACY DATABASE</span>
            <h2>Registered medicines</h2>
            <p>Browse and search your medicine catalogue.</p>
          </div>

          <span className="mg-record-pill">
            {filtered.length} records
          </span>
        </div>

        <div className="mg-medicine-toolbar">
          <div className="mg-medicine-search">
            <Activity size={19} />
            <input
              aria-label="Search medicines"
              placeholder="Search by medicine name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter medicine category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="mg-medicine-empty">
            <Activity size={25} />
            <h3>Loading medicine records</h3>
            <p>Connecting to your medicine database...</p>
          </div>
        ) : filtered.length ? (
          <div className="mg-medicine-grid">
            {filtered.map((m) => (
              <article className="mg-medicine-card" key={m.id}>
                <div className="mg-medicine-card-top">
                  <div className="mg-medicine-card-icon">
                    <Pill size={23} />
                  </div>
                  <span className="mg-medicine-card-id">#{m.id}</span>
                </div>

                <span className="mg-medicine-card-category">
                  {m.category}
                </span>

                <h3>{m.name}</h3>

                <div className="mg-medicine-card-bottom">
                  <span>Stock unit</span>
                  <strong>{m.unit}</strong>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mg-medicine-empty">
            <Pill size={28} />
            <h3>No medicines found</h3>
            <p>Try another search or register a new medicine.</p>
          </div>
        )}

        <div className="mg-medicine-footer">
          <span>MEDIGUARD AI · Medicine management</span>
          <span>{filtered.length} of {medicines.length} records</span>
        </div>

        <p className="mg-medicine-note">
          Medicine editing and deletion are not available in the current backend.
        </p>
      </section>
    </div>
  )
}

/* --------------------------------------------------
   INVENTORY
-------------------------------------------------- */

function InventoryPage() {
  const { session } = useAuth()
  const inventory = useData<Inventory[]>('/inventory')
  const medicines = useData<Medicine[]>('/medicines')
  const hospitals = useData<Hospital[]>('/hospitals')

  const [form, setForm] = useState(false)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!session) return

    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')

    try {
      await api('/inventory', {
        token: session.token,
        method: 'POST',
        body: {
          hospital_id: Number(f.get('hospital')),
          medicine_id: Number(f.get('medicine')),
          quantity: Number(f.get('quantity')),
          daily_consumption: Number(f.get('consumption')),
          minimum_stock: Number(f.get('minimum')),
          expiry_date: f.get('expiry') || null,
        },
      })

      setForm(false)
      await inventory.mutate()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add inventory'
      )
    } finally {
      setBusy(false)
    }
  }

  const records = (inventory.data || []).filter((r) =>
    `${r.medicine} ${r.hospital}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <>
      <Heading
        title="Inventory management"
        description="Keep track of available stock across your hospitals."
        action={
          <button
            className="primary-button heading-action"
            onClick={() => setForm(!form)}
          >
            <Plus size={15} /> Add inventory
          </button>
        }
      />

      <Problem error={
        inventory.error || medicines.error || hospitals.error
      } />

      {error && (
        <div className="error inline-alert" role="alert">{error}</div>
      )}

      {form && (
        <div className="panel inline-alert">
          <div className="panel-head">
            <div>
              <h2>Add inventory record</h2>
              <p>
                Each hospital and medicine pair can have one inventory record.
              </p>
            </div>
          </div>

          <form onSubmit={add}>
            <div className="form-grid">
              <label className="form-field">
                Hospital
                <select name="hospital" required defaultValue="">
                  <option value="" disabled>Select hospital</option>
                  {hospitals.data?.map((h) => (
                    <option value={h.id} key={h.id}>{h.name}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Medicine
                <select name="medicine" required defaultValue="">
                  <option value="" disabled>Select medicine</option>
                  {medicines.data?.map((m) => (
                    <option value={m.id} key={m.id}>{m.name}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Quantity
                <input name="quantity" type="number" min="0" step="1" required />
              </label>

              <label className="form-field">
                Daily consumption
                <input name="consumption" type="number" min="0" step="any" required />
              </label>

              <label className="form-field">
                Minimum stock
                <input name="minimum" type="number" min="0" step="1" defaultValue="10" required />
              </label>

              <label className="form-field">
                Expiry date (optional)
                <input name="expiry" type="date" />
              </label>
            </div>

            <div className="form-actions">
              <button className="primary-button heading-action" disabled={busy}>
                {busy ? 'Saving…' : 'Save inventory'}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setForm(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </form>

          <p className="feature-note">
            A hospital must already exist in the backend.
          </p>
        </div>
      )}

      <Panel
        title="Current stock"
        subtitle="A live snapshot of your inventory records"
      >
        <div className="tools">
          <input
            className="search-input"
            placeholder="Search medicine or hospital"
            aria-label="Search inventory"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <InventoryTable records={records} />

        <p className="feature-note">
          Stock updates, batches and movement history are not supported
          by the supplied backend.
        </p>
      </Panel>
    </>
  )
}

/* --------------------------------------------------
   PREDICTIONS
-------------------------------------------------- */

function Predictions() {
  const risks = useData<Analysis>('/stockout-analysis')
  const reorder = useData<Reorders>('/reorder-recommendations')

  const data = risks.data?.analysis || []

  return (
    <>
      <Heading
        title="Stockout prediction"
        description="Understand stockout risk and prioritize your next action."
      />

      <Problem error={risks.error || reorder.error} />

      <div className="stat-grid">
        {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
          <Stat
            key={level}
            label={`${level.charAt(0)}${level.slice(1).toLowerCase()} risk`}
            value={
              risks.data
                ? data.filter((r) => r.risk_level === level).length
                : '—'
            }
            sub="Inventory records"
            icon={Activity}
          />
        ))}
      </div>

      <div className="dashboard-grid">
        <Panel
          title="Stockout risk assessment"
          subtitle="Based on remaining days, consumption and supplier lead time"
        >
          <RiskRows risks={data} />

          <p className="feature-note">
            Risk is a deterministic backend calculation, not a trained
            machine-learning model. Records with no daily consumption
            are marked UNKNOWN.
          </p>
        </Panel>

        <Panel
          title="Reorder recommendations"
          subtitle="30-day target · human approval required"
        >
          {reorder.data?.recommendations.length ? (
            <div className="risk-list">
              {reorder.data.recommendations.map((r) => (
                <div className="risk-row" key={r.inventory_id}>
                  <div>
                    <strong>{r.medicine} · {r.hospital}</strong>
                    <p>
                      Current {r.current_stock} · Recommended order{' '}
                      {r.recommended_order_quantity}
                    </p>
                  </div>
                  <Badge value={r.urgency} />
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No recommendations"
              description="Recommendations appear when stock is below the backend’s 30-day target."
            />
          )}
        </Panel>
      </div>
    </>
  )
}

/* --------------------------------------------------
   ANALYTICS
-------------------------------------------------- */

function Analytics() {
  const analytics = useData<AnalyticsData>('/analytics')
  const medicines = useData<Medicine[]>('/medicines')

  const categories = useMemo(
    () =>
      Object.entries(
        (medicines.data || []).reduce<Record<string, number>>((a, m) => {
          a[m.category] = (a[m.category] || 0) + 1
          return a
        }, {})
      ).map(([name, value]) => ({ name, value })),
    [medicines.data]
  )

  const hospitals =
    analytics.data?.hospital_wise_analytics || []

  return (
    <>
      <Heading
        title="Analytics & reports"
        description="Explore your current inventory snapshot across hospitals."
      />

      <Problem error={analytics.error || medicines.error} />

      <div className="stat-grid">
        <Stat
          label="Hospitals"
          value={analytics.data?.analytics_summary.total_hospitals ?? '—'}
          sub="In your network"
          icon={Activity}
        />

        <Stat
          label="Medicines"
          value={analytics.data?.analytics_summary.total_medicines ?? '—'}
          sub="In the catalogue"
          icon={Pill}
        />

        <Stat
          label="Inventory records"
          value={analytics.data?.analytics_summary.total_inventory_records ?? '—'}
          sub="Across hospitals"
          icon={Boxes}
        />

        <Stat
          label="Expired items"
          value={analytics.data?.analytics_summary.expired_medicines ?? '—'}
          sub="Inventory records"
          icon={CalendarDays}
        />
      </div>

      <div className="dashboard-grid">
        <Panel
          title="Stock by hospital"
          subtitle="Current stock quantity, not a historical trend"
        >
          {hospitals.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hospitals}>
                  <CartesianGrid stroke="#edf2f4" vertical={false} />
                  <XAxis dataKey="hospital_name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar
                    dataKey="total_stock_quantity"
                    fill="#087f83"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty
              title="No hospital data"
              description="Analytics will appear when your backend has hospital records."
            />
          )}
        </Panel>

        <Panel
          title="Medicine categories"
          subtitle="Distribution of catalogue items"
        >
          {categories.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {categories.map((c, i) => (
                      <Cell
                        key={c.name}
                        fill={['#087f83', '#76babc', '#aacdd0', '#24526a'][i % 4]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty
              title="No category data"
              description="Add medicines to see the category distribution."
            />
          )}
        </Panel>
      </div>

      <p className="feature-note">
        The backend does not supply historical trends, date-range filters
        or report exports.
      </p>
    </>
  )
}

/* --------------------------------------------------
   AI ASSISTANT
-------------------------------------------------- */

function Assistant() {
  const { session } = useAuth()

  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string }[]
  >([])

  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(text: string) {
    if (!text.trim() || !session || busy) return

    const q = text.trim()

    setMessages((m) => [...m, { role: 'user', text: q }])
    setQuestion('')
    setBusy(true)
    setError('')

    try {
      const result = await api<{ answer: string }>('/ai-assistant', {
        token: session.token,
        method: 'POST',
        body: { question: q },
      })

      setMessages((m) => [
        ...m,
        { role: 'assistant', text: result.answer },
      ])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach assistant'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Heading
        title="AI assistant"
        description="Ask questions about your current inventory."
      />

      <div className="panel chat">
        <div className="panel-head">
          <div>
            <h2>Inventory assistant</h2>
            <p>Powered by your existing Groq integration</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => {
              setMessages([])
              setError('')
            }}
            disabled={busy}
          >
            Clear chat
          </button>
        </div>

        {!messages.length && (
          <div className="chat-intro">
            <span className="stat-icon">
              <Sparkles size={22} />
            </span>

            <h2>How can I help today?</h2>
            <p>Ask about stock levels, risks, or reorder priorities.</p>

            <div className="suggestions">
              {[
                'Which medicines are at risk of stockout?',
                'What should we reorder first?',
                'Are any medicines expiring soon?',
              ].map((q) => (
                <button
                  className="secondary-button"
                  key={q}
                  onClick={() => send(q)}
                  disabled={busy}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="chat-messages" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.role}`}>
              <b>{m.role === 'user' ? 'You' : 'MEDIGUARD AI'}</b>
              <br />
              {m.text}
            </div>
          ))}

          {busy && <div className="message">Thinking…</div>}
        </div>

        {error && (
          <div className="error" role="alert">{error}</div>
        )}

        <form
          className="chat-form"
          onSubmit={(e) => {
            e.preventDefault()
            send(question)
          }}
        >
          <input
            className="search-input"
            aria-label="Ask the assistant"
            placeholder="Ask about your inventory…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={2000}
          />

          <button
            className="primary-button heading-action"
            disabled={busy || !question.trim()}
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        </form>

        <p className="feature-note">
          Responses are informational, not medical advice.
          Orders require human approval. Chat history is not stored.
        </p>
      </div>
    </>
  )
}

/* --------------------------------------------------
   PROFILE
-------------------------------------------------- */
function Profile() {
  const { session, logout } = useAuth()

  const email = session?.user.email || 'Not available'
  const initial = email.charAt(0).toUpperCase()
  const accountId = session?.user.user_id
  const isActive = Boolean(session?.user.is_active)

  return (
    <div className="mg-profile-page">

      <Heading
        title="My profile"
        description="Manage your account information and session settings."
      />

      {/* Profile hero */}
      <div className="mg-profile-hero">
        <div className="mg-profile-hero-top">
          <div className="mg-profile-avatar">
            {initial}
          </div>

          <div className="mg-profile-identity">
            <span className="mg-profile-eyebrow">
              MEDIGUARD AI ACCOUNT
            </span>

            <h2>Administrator</h2>

            <p>{email}</p>

            <span className={`mg-profile-status ${isActive ? 'active' : 'inactive'}`}>
              <span className="mg-status-dot" />
              {isActive ? 'Active account' : 'Inactive account'}
            </span>
          </div>
        </div>

        <div className="mg-profile-hero-footer">
          <span>Healthcare Inventory Management</span>
          <span>Account ID: #{accountId ?? '—'}</span>
        </div>
      </div>

      {/* Account overview */}
      <div className="mg-profile-section-heading">
        <div>
          <h2>Account overview</h2>
          <p>Your registered account information.</p>
        </div>
      </div>

      <div className="mg-profile-info-grid">

        <div className="mg-profile-info-card">
          <div className="mg-profile-info-icon email-icon">
            <span>@</span>
          </div>

          <div>
            <span className="mg-profile-label">Email address</span>
            <h3>{email}</h3>
            <p>Registered email</p>
          </div>
        </div>

        <div className="mg-profile-info-card">
          <div className="mg-profile-info-icon id-icon">
            <span>#</span>
          </div>

          <div>
            <span className="mg-profile-label">Account ID</span>
            <h3>#{accountId ?? '—'}</h3>
            <p>Unique account identifier</p>
          </div>
        </div>

        <div className="mg-profile-info-card">
          <div className="mg-profile-info-icon status-icon">
            <span>✓</span>
          </div>

          <div>
            <span className="mg-profile-label">Account status</span>
            <h3>{isActive ? 'ACTIVE' : 'INACTIVE'}</h3>
            <p>Current account status</p>
          </div>
        </div>

      </div>

      {/* Security section */}
      <div className="mg-profile-security">
        <div className="mg-profile-security-icon">
          <span>♢</span>
        </div>

        <div className="mg-profile-security-content">
          <h3>Account security</h3>
          <p>
            Your account information is retrieved from the MEDIGUARD AI
            backend. Profile editing and password changes are not yet
            supported by the available backend endpoints.
          </p>
        </div>

        <span className="mg-security-tag">Protected</span>
      </div>

      {/* Sign out */}
      <div className="mg-profile-logout-card">
        <div>
          <h3>Sign out of your account</h3>
          <p>End your current MEDIGUARD AI session.</p>
        </div>

        <button
          className="mg-profile-logout-button"
          onClick={logout}
        >
          Sign out
        </button>
      </div>

      <div className="mg-profile-footer">
        <span>MEDIGUARD AI</span>
        <span>Intelligent Healthcare Inventory Management</span>
      </div>

    </div>
  )
}


/* --------------------------------------------------
   NOTIFICATIONS
-------------------------------------------------- */

function Notifications() {
  const risk = useData<Analysis>('/stockout-analysis')

  const alerts = (risk.data?.analysis || []).filter(
    (r) =>
      ['HIGH', 'CRITICAL'].includes(r.risk_level) ||
      ['EXPIRED', 'EXPIRING SOON'].includes(r.expiry_status)
  )

  return (
    <>
      <Heading
        title="Notifications"
        description="Current inventory alerts that may need your attention."
      />

      <Problem error={risk.error} />

      <Panel
        title="Current alerts"
        subtitle="Derived from live stock analysis; not stored notifications"
      >
        <RiskRows risks={alerts} />

        <p className="feature-note">
          Expiry status and stockout risk come from the backend analysis.
          There is no persistent notifications endpoint.
        </p>
      </Panel>
    </>
  )
}

/* --------------------------------------------------
   MAIN WORKSPACE ROUTER
-------------------------------------------------- */

export function WorkspacePage({ section }: { section: string }) {
  switch (section) {
    case 'dashboard':
      return <Dashboard />

    case 'medicines':
      return <Medicines />

    case 'inventory':
      return <InventoryPage />

    case 'predictions':
      return <Predictions />

    case 'analytics':
      return <Analytics />

    case 'assistant':
      return <Assistant />

    case 'profile':
      return <Profile />

    case 'notifications':
      return <Notifications />

    default:
      return null
  }
}
