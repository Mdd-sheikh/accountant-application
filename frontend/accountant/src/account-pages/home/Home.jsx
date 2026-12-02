import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { motion } from 'framer-motion'
import './Home.css'
import { Context } from '../../context/Context'
import StatusBadge from '../components/StatusBadge'
import GettingStarted from './GettingStarted'
import DemoBanner from '../components/DemoBanner'
import { AnimatedNumber, RevenueChart, StatusDonut } from './charts'
import { authHeaders, compactINR, formatDate, formatINR, formatINRWhole, greeting } from '../../utils/format'
import { buildLocalSummary } from '../../utils/localSummary'
import useRole from '../../utils/useRole'
import { DOCS, DOC_ORDER } from '../documents/docConfig'

const RANGES = [
  { value: 'fy', label: 'This financial year' },
  { value: 'month', label: 'This month' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
]

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } } }

const Kpi = ({ icon, tone, label, children, sub }) => (
  <motion.div variants={rise} className="ac-card hm-kpi">
    <div className={`hm-kpi-icon tone-${tone}`}><i className={`fa-solid ${icon}`} /></div>
    <div className="hm-kpi-body">
      <p>{label}</p>
      <h3>{children}</h3>
      <div className="hm-kpi-sub">{sub}</div>
    </div>
  </motion.div>
)

const Home = () => {
  const { API_URL, userinformation, companyList, invoices, UserCustomerData, items } = useContext(Context)
  const navigate = useNavigate()
  const { canWrite } = useRole()

  const [range, setRange] = useState('fy')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showNew, setShowNew] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await axios.get(`${API_URL}/dashboard/summary`, { ...authHeaders(), params: { range } })
      setData(res.data)
    } catch (e) {
      const status = e.response?.status
      if (status === 401) {
        setError('Your session expired. Please log in again.')
      } else if (invoices.length || status === 404 || !e.response) {
        // The server has no dashboard endpoint yet (older deployment) or is unreachable:
        // work out the figures from the invoices already loaded instead of failing.
        setData(buildLocalSummary({ invoices, customers: UserCustomerData.length, items: items.length, range }))
      } else {
        setError(e.response?.data?.message || 'Could not load your dashboard. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [API_URL, range, invoices, UserCustomerData.length, items.length])

  useEffect(() => { load() }, [load])

  const firstName = (userinformation?.name || '').split(' ')[0]
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  // ---------- header ----------
  const header = (
    <div className="ac-page-head">
      <div>
        <h1>{greeting()}{firstName ? `, ${firstName}` : ''} 👋</h1>
        <p>{today} · here's how your business is doing</p>
      </div>
      <div className="ac-actions">
        <select className="ac-select hm-range" value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
          {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <button className="ac-btn ac-btn-ghost" onClick={load} disabled={loading} title="Refresh">
          <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`} />
        </button>
        {canWrite && <div className="hm-new">
          <button className="ac-btn ac-btn-primary" onClick={() => setShowNew(!showNew)} aria-expanded={showNew}>
            <i className="fa-solid fa-plus" /> Create <i className="fa-solid fa-chevron-down hm-chev" />
          </button>
          {showNew && (
            <div className="hm-new-menu" onMouseLeave={() => setShowNew(false)}>
              {DOC_ORDER.map((t) => (
                <Link key={t} to={DOCS[t].createPath} onClick={() => setShowNew(false)}>
                  <i className={`fa-solid ${DOCS[t].icon}`} /> {DOCS[t].label}
                </Link>
              ))}
              <Link to="/503/purchases/create" onClick={() => setShowNew(false)}><i className="fa-solid fa-cart-shopping" /> Purchase</Link>
              <Link to="/503/expenses" onClick={() => setShowNew(false)}><i className="fa-solid fa-receipt" /> Expense</Link>
            </div>
          )}
        </div>}
      </div>
    </div>
  )

  if (loading && !data) {
    return (
      <div className="home">
        {header}
        <div className="hm-kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="ac-skel" style={{ height: 118 }} />)}</div>
        <div className="ac-skel" style={{ height: 340, marginTop: 20 }} />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="home">
        {header}
        <div className="ac-card ac-empty">
          <i className="fa-solid fa-triangle-exclamation" />
          <strong>Something went wrong</strong>
          <p>{error}</p>
          <button className="ac-btn ac-btn-primary" style={{ marginTop: 14 }} onClick={load}>Try again</button>
        </div>
      </div>
    )
  }

  const { period, receivables, growth, counts, statusBreakdown, monthly, topCustomers, topItems, recentInvoices, dueSoon } = data
  const credits = data.credits || { total: 0 }
  const expenses = data.expenses || { total: 0, inputGst: 0, byCategory: [] }
  const hasInvoices = counts.invoices > 0
  const growthUp = growth.percent >= 0

  // onboarding checklist
  const steps = [
    { done: companyList.length > 0, label: 'Add your company details', to: '/503/company', icon: 'fa-building' },
    { done: counts.customers > 0, label: 'Add your first customer', to: '/503/customer', icon: 'fa-user-plus' },
    { done: counts.items > 0, label: 'Add products or services', to: '/503/item', icon: 'fa-box' },
    { done: hasInvoices, label: 'Create your first invoice', to: '/503/invoice/create', icon: 'fa-file-invoice' },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="home">
      {header}
      {canWrite && <DemoBanner />}
      {canWrite && <GettingStarted />}

      {data.local && (
        <div className="hm-notice" role="status">
          <i className="fa-solid fa-circle-info" />
          <span>Showing figures worked out from your loaded invoices. Redeploy the latest backend to unlock expenses, credit notes and GST-payable analytics.</span>
        </div>
      )}

      {/* ---------- setup checklist ---------- */}
      {doneCount < steps.length && (
        <motion.div className="ac-card hm-setup" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="hm-setup-head">
            <div>
              <h2>Get set up in {steps.length - doneCount} step{steps.length - doneCount === 1 ? '' : 's'}</h2>
              <p>Complete these to start billing with confidence.</p>
            </div>
            <div className="hm-progress" aria-label={`${doneCount} of ${steps.length} done`}>
              <div style={{ width: `${(doneCount / steps.length) * 100}%` }} />
            </div>
          </div>
          <div className="hm-steps">
            {steps.map((s) => (
              <button key={s.label} className={`hm-step ${s.done ? 'done' : ''}`} onClick={() => !s.done && navigate(s.to)} disabled={s.done}>
                <i className={`fa-solid ${s.done ? 'fa-circle-check' : s.icon}`} />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* ---------- KPIs ---------- */}
      <motion.div className="hm-kpis" variants={container} initial="hidden" animate="show" key={range}>
        <Kpi icon="fa-chart-line" tone="blue" label={`Net sales · ${data.rangeLabel}`}
          sub={
            <>
              <span className={`hm-trend ${growthUp ? 'up' : 'down'}`}>
                <i className={`fa-solid fa-arrow-${growthUp ? 'trend-up' : 'trend-down'}`} />
                {growthUp ? '+' : ''}{growth.percent}% <em>vs last month</em>
              </span>
              {credits.total > 0 && <div className="hm-sub2">after {formatINRWhole(credits.total)} credit notes</div>}
            </>
          }>
          <AnimatedNumber value={period.netSales ?? period.sales} format={formatINRWhole} />
        </Kpi>

        <Kpi icon="fa-circle-check" tone="green" label="Received"
          sub={<span>{period.collectionRate}% of billed collected</span>}>
          <AnimatedNumber value={period.received} format={formatINRWhole} />
        </Kpi>

        <Kpi icon="fa-hourglass-half" tone="amber" label="Outstanding"
          sub={
            receivables.overdueCount > 0
              ? <span className="hm-danger"><i className="fa-solid fa-circle-exclamation" /> {formatINRWhole(receivables.overdue)} overdue · {receivables.overdueCount} invoice{receivables.overdueCount === 1 ? '' : 's'}</span>
              : <span>{receivables.outstandingCount} open invoice{receivables.outstandingCount === 1 ? '' : 's'}</span>
          }>
          <AnimatedNumber value={receivables.outstanding} format={formatINRWhole} />
        </Kpi>

        <Kpi icon="fa-percent" tone="violet" label="GST payable (net)"
          sub={<span>Collected {compactINR(period.gst)}{credits.gst > 0 ? ` − credits ${compactINR(credits.gst)}` : ''}{expenses.inputGst > 0 ? ` − input ${compactINR(expenses.inputGst)}` : ''}</span>}>
          <AnimatedNumber value={data.gstPayable ?? period.gst} format={formatINRWhole} />
        </Kpi>
      </motion.div>

      {/* ---------- quick numbers ---------- */}
      <div className="hm-mini">
        <div className="ac-card"><span>Profit (before tax)</span><b className={data.profit < 0 ? 'hm-danger' : ''}>{formatINRWhole(data.profit)}</b></div>
        <div className="ac-card"><span>Expenses</span><b>{formatINRWhole(expenses.total)}</b></div>
        <div className="ac-card"><span>Invoices · avg.</span><b>{period.invoices} · {compactINR(period.average)}</b></div>
        <div className="ac-card"><span>You owe suppliers</span><b className={data.payables?.overdue > 0 ? 'hm-danger' : ''}>{formatINRWhole(data.payables?.outstanding || 0)}</b></div>
      </div>

      {/* ---------- charts ---------- */}
      <div className="hm-grid hm-grid-main">
        <div className="ac-card">
          <div className="ac-card-head"><h2>Sales vs received · last 12 months</h2></div>
          <RevenueChart data={monthly} />
        </div>
        <div className="ac-card">
          <div className="ac-card-head"><h2>Invoice status</h2></div>
          <StatusDonut breakdown={statusBreakdown} />
        </div>
      </div>

      {/* ---------- lists ---------- */}
      <div className="hm-grid hm-grid-main">
        <div className="ac-card">
          <div className="ac-card-head">
            <h2>Recent invoices</h2>
            <Link to="/503/invoice">View all</Link>
          </div>
          {recentInvoices.length === 0 ? (
            <div className="ac-empty">
              <i className="fa-solid fa-file-invoice" />
              <strong>No invoices yet</strong>
              <p>Create your first GST invoice in under a minute.</p>
              <Link to="/503/invoice/create" className="ac-btn ac-btn-primary" style={{ marginTop: 14 }}>Create invoice</Link>
            </div>
          ) : (
            <div className="ac-table-wrap">
              <table className="ac-table stack">
                <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th className="num">Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {recentInvoices.map((i) => (
                    <tr key={i._id}>
                      <td data-label="Invoice" className="strong">{i.invoiceNumber}</td>
                      <td data-label="Customer">{i.customer}</td>
                      <td data-label="Date">{formatDate(i.date)}</td>
                      <td data-label="Amount" className="num strong">{formatINR(i.totalAmount)}</td>
                      <td data-label="Status"><StatusBadge status={i.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="hm-stack">
          <div className="ac-card">
            <div className="ac-card-head"><h2>Payments due</h2></div>
            {dueSoon.length === 0 ? (
              <p className="hm-muted">Nothing pending with a due date. 🎉</p>
            ) : (
              <ul className="hm-list">
                {dueSoon.map((d) => (
                  <li key={d._id}>
                    <div><b>{d.customer}</b><small>{d.invoiceNumber} · due {formatDate(d.dueDate)}</small></div>
                    <div className="hm-list-right">
                      <b>{formatINR(d.balance)}</b>
                      {d.status === 'overdue' && <span className="ac-badge ac-badge-red">Overdue</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="ac-card">
            <div className="ac-card-head"><h2>Top customers</h2></div>
            {topCustomers.length === 0 ? (
              <p className="hm-muted">Your best customers will show up here.</p>
            ) : (
              <ul className="hm-list">
                {topCustomers.map((c, idx) => {
                  const pct = Math.round((c.total / topCustomers[0].total) * 100)
                  return (
                    <li key={c.name + idx} className="hm-bar-row">
                      <div className="hm-bar-top"><b>{c.name}</b><span>{compactINR(c.total)}</span></div>
                      <div className="hm-bar"><motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: 0.1 * idx }} /></div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {topItems.length > 0 && (
        <div className="ac-card" style={{ marginTop: 20 }}>
          <div className="ac-card-head"><h2>Best-selling items</h2></div>
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead><tr><th>Item</th><th className="num">Qty sold</th><th className="num">Revenue</th></tr></thead>
              <tbody>
                {topItems.map((i) => (
                  <tr key={i.name}><td data-label="Item" className="strong">{i.name}</td><td data-label="Qty sold" className="num">{i.quantity}</td><td data-label="Revenue" className="num strong">{formatINR(i.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Home
