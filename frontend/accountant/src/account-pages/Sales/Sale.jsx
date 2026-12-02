import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import './Sales.css'
import { Context } from '../../context/Context'
import Modal from '../components/Modal'
import ShareModal from '../documents/ShareModal'
import ComplianceModal from '../documents/ComplianceModal'
import FollowUps from '../documents/FollowUps'
import BankImportModal from './BankImportModal'
import DemoBanner from '../components/DemoBanner'
import { Lock } from '../components/FeatureGate'
import useFeature from '../../utils/useFeature'
import { DEMO_HINT_KEY } from '../../utils/guideEvents'
import StatusBadge from '../components/StatusBadge'
import { authHeaders, downloadPDF, formatDate, formatINR, formatINRWhole } from '../../utils/format'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'partial', label: 'Partial' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' },
  { key: 'cancelled', label: 'Cancelled' },
]

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card', 'Other']
const today = () => new Date().toISOString().split('T')[0]

const Sale = () => {
  const { API_URL, invoices, loadAllData } = useContext(Context)

  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') || '')
  const [tab, setTab] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [viewing, setViewing] = useState(null)
  const [paying, setPaying] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [sharing, setSharing] = useState(null)
  const [followOpen, setFollowOpen] = useState(false)
  const [bankOpen, setBankOpen] = useState(false)
  const bankLock = useFeature('bank')
  // after the demo: tell the person which button sends the invoice
  const [demoHint, setDemoHint] = useState(() => { try { return sessionStorage.getItem(DEMO_HINT_KEY) } catch { return null } })
  const clearHint = () => { try { sessionStorage.removeItem(DEMO_HINT_KEY) } catch { /* ignore */ } setDemoHint(null) }
  const [followCount, setFollowCount] = useState(null)
  const [compliance, setCompliance] = useState(null)
  const [busy, setBusy] = useState(false)
  const [payForm, setPayForm] = useState({ amount: '', method: 'Cash', date: today(), note: '' })

  // links from quick search / notifications arrive as ?q=...
  useEffect(() => { setSearch(params.get('q') || ''); setPage(1) }, [params])

  const statusOf = (inv) => inv.displayStatus || 'unpaid'
  const dateOf = (inv) => new Date(inv.date || inv.createdAt)

  // ---------- filtering ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const fromD = from ? new Date(from) : null
    const toD = to ? new Date(to + 'T23:59:59') : null

    return invoices.filter((inv) => {
      if (tab !== 'all' && statusOf(inv) !== tab) return false
      const d = dateOf(inv)
      if (fromD && d < fromD) return false
      if (toD && d > toD) return false
      if (!q) return true
      return (
        (inv.invoiceNumber || '').toLowerCase().includes(q) ||
        (inv.customer?.name || '').toLowerCase().includes(q) ||
        (inv.customer?.customerGst || '').toLowerCase().includes(q)
      )
    })
  }, [invoices, search, tab, from, to])

  const counts = useMemo(() => {
    const c = { all: invoices.length }
    invoices.forEach((i) => { c[statusOf(i)] = (c[statusOf(i)] || 0) + 1 })
    return c
  }, [invoices])

  const totals = useMemo(() => {
    const live = filtered.filter((i) => statusOf(i) !== 'cancelled')
    return {
      billed: live.reduce((s, i) => s + (i.totalAmount || 0), 0),
      received: live.reduce((s, i) => s + (i.paidAmount || 0), 0),
      balance: live.reduce((s, i) => s + (i.balance || 0), 0),
    }
  }, [filtered])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize)

  const resetPage = (fn) => (e) => { fn(e.target ? e.target.value : e); setPage(1) }

  // ---------- actions ----------
  const downloadInvoicePDF = async (inv) => {
    try {
      await downloadPDF(axios, `${API_URL}/invoice/get/invoicepdf/${inv._id}`, `invoice-${(inv.invoiceNumber || inv._id).replace(/\//g, '-')}.pdf`)
    } catch (e) {
      toast.error(e.message)
    }
  }

  const openPay = (inv) => {
    setPayForm({ amount: String(inv.balance || ''), method: 'Cash', date: today(), note: '' })
    setPaying(inv)
  }

  const submitPayment = async () => {
    const amount = Number(payForm.amount)
    if (!(amount > 0)) return toast.error('Enter a valid amount')
    setBusy(true)
    try {
      await axios.post(`${API_URL}/invoice/payment/${paying._id}`, payForm, authHeaders())
      toast.success('Payment recorded')
      setPaying(null)
      await loadAllData()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not record payment')
    } finally {
      setBusy(false)
    }
  }

  const confirmCancel = async () => {
    setBusy(true)
    try {
      await axios.patch(`${API_URL}/invoice/cancel/${cancelling._id}`, {}, authHeaders())
      toast.success('Invoice cancelled')
      setCancelling(null)
      await loadAllData()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not cancel invoice')
    } finally {
      setBusy(false)
    }
  }

  const exportCSV = () => {
    if (!filtered.length) return toast.info('Nothing to export')
    const head = ['Invoice No', 'Date', 'Due Date', 'Customer', 'Customer GSTIN', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total', 'Received', 'Balance', 'Status']
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = filtered.map((i) => [
      i.invoiceNumber, formatDate(i.date || i.createdAt), i.dueDate ? formatDate(i.dueDate) : '',
      i.customer?.name, i.customer?.customerGst, i.subTotal, i.cgst, i.sgst, i.igst,
      i.totalAmount, i.paidAmount || 0, i.balance, statusOf(i),
    ].map(esc).join(','))
    const blob = new Blob([[head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invoices-${today()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const clearFilters = () => { setSearch(''); setTab('all'); setFrom(''); setTo(''); setPage(1) }
  const filtering = search || tab !== 'all' || from || to

  // how many invoices need chasing (shown on the Follow-ups button)
  useEffect(() => {
    axios.get(`${API_URL}/invoice/followups`, authHeaders())
      .then(({ data }) => setFollowCount(data.items.length))
      .catch(() => setFollowCount(null))
  }, [API_URL, invoices])

  return (
    <div className="sales">
      <div className="ac-page-head">
        <div>
          <h1>Invoices</h1>
          <p>Track what you've billed, collected and are still owed.</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost fu-btn" onClick={() => setFollowOpen(true)}>
            <i className="fa-solid fa-bell" /> Follow-ups{followCount > 0 && <span className="fu-count">{followCount}</span>}
          </button>
          <button className="ac-btn ac-btn-ghost" onClick={() => (bankLock.locked ? bankLock.unlock() : setBankOpen(true))}><i className="fa-solid fa-building-columns" /> Import bank statement<Lock feature="bank" /></button>
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV}><i className="fa-solid fa-file-csv" /> Export CSV</button>
          <Link to="/503/invoice/create" className="ac-btn ac-btn-primary"><i className="fa-solid fa-plus" /> Create invoice</Link>
        </div>
      </div>

      <DemoBanner />
      {demoHint && rows.some((r) => r.isDemo) && (
        <div className="dm-hint" role="status">
          <i className="fa-solid fa-hand-pointer" />
          <span>
            {demoHint === 'look'
              ? <>Your demo invoice is below. Press the glowing <b>Share</b> button whenever you want to see how sending works.</>
              : <>Press the glowing <b>Share</b> button on your demo invoice, then choose <b>{demoHint === 'email' ? 'Email' : 'WhatsApp'}</b> to send it. Try sending it to yourself first.</>}
          </span>
          <button type="button" onClick={clearHint}>Got it</button>
        </div>
      )}

      {/* summary strip */}
      <div className="inv-summary">
        <div className="ac-card"><span>Billed</span><b>{formatINRWhole(totals.billed)}</b></div>
        <div className="ac-card"><span>Received</span><b className="green">{formatINRWhole(totals.received)}</b></div>
        <div className="ac-card"><span>Outstanding</span><b className="amber">{formatINRWhole(totals.balance)}</b></div>
      </div>

      <div className="ac-card inv-panel">
        <div className="inv-filters">
          <div className="ac-search">
            <i className="fa-solid fa-magnifying-glass" />
            <input className="ac-input" placeholder="Search invoice no., customer or GSTIN" value={search} onChange={resetPage(setSearch)} />
          </div>
          <div className="inv-dates">
            <input type="date" className="ac-input" value={from} max={to || undefined} onChange={resetPage(setFrom)} aria-label="From date" />
            <span>to</span>
            <input type="date" className="ac-input" value={to} min={from || undefined} onChange={resetPage(setTo)} aria-label="To date" />
          </div>
          {filtering && <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={clearFilters}>Clear</button>}
        </div>

        <div className="ac-tabs inv-tabs">
          {TABS.map((t) => (
            <button key={t.key} className={`ac-tab ${tab === t.key ? 'active' : ''}`} onClick={() => { setTab(t.key); setPage(1) }}>
              {t.label}<small>{counts[t.key] || 0}</small>
            </button>
          ))}
        </div>

        <div className="ac-table-wrap">
          <table className="ac-table stack">
            <thead>
              <tr>
                <th>Invoice</th><th>Customer</th><th>Date</th><th>Due</th>
                <th className="num">Amount</th><th className="num">Balance</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="ac-empty">
                      <i className="fa-solid fa-file-invoice" />
                      <strong>{filtering ? 'No invoices match your filters' : 'No invoices yet'}</strong>
                      <p>{filtering ? 'Try a different search or clear the filters.' : 'Create your first invoice to see it here.'}</p>
                    </div>
                  </td>
                </tr>
              ) : rows.map((inv) => {
                const status = statusOf(inv)
                const cancelled = status === 'cancelled'
                return (
                  <tr key={inv._id} className={cancelled ? 'is-cancelled' : ''}>
                    <td data-label="Invoice" className="strong">{inv.invoiceNumber}</td>
                    <td data-label="Customer">{inv.customer?.name || '—'}{inv.customer?.customerGst && <span className="sub">{inv.customer.customerGst}</span>}</td>
                    <td data-label="Date">{formatDate(inv.date || inv.createdAt)}</td>
                    <td data-label="Due">{formatDate(inv.dueDate)}</td>
                    <td data-label="Amount" className="num strong">{formatINR(inv.totalAmount)}</td>
                    <td data-label="Balance" className="num">{formatINR(inv.balance)}</td>
                    <td data-label="Status"><StatusBadge status={status} /></td>
                    <td className="act">
                      <div className="ac-row-actions">
                        <button className="ac-icon-btn" title="View" onClick={() => setViewing(inv)}><i className="fa-regular fa-eye" /></button>
                        <Link className="ac-icon-btn" title="Duplicate this invoice" to={`/503/invoice/create?from=${inv._id}`}><i className="fa-regular fa-copy" /></Link>
                        <button className={`ac-icon-btn${inv.isDemo && demoHint ? ' guide-pulse' : ''}`} title="Share" data-guide={inv.isDemo ? 'share-demo' : undefined} onClick={() => { if (inv.isDemo) clearHint(); setSharing(inv) }}><i className="fa-solid fa-share-nodes" /></button>
                        {!cancelled && <button className="ac-icon-btn" title="E-invoice / e-way bill file" onClick={() => setCompliance(inv)}><i className="fa-solid fa-file-code" /></button>}
                        <button className="ac-icon-btn" title="Download PDF" onClick={() => downloadInvoicePDF(inv)}><i className="fa-solid fa-download" /></button>
                        {!cancelled && status !== 'paid' && (
                          <button className="ac-icon-btn success" title="Record payment" onClick={() => openPay(inv)}><i className="fa-solid fa-indian-rupee-sign" /></button>
                        )}
                        {!cancelled && (
                          <button className="ac-icon-btn danger" title="Cancel invoice" onClick={() => setCancelling(inv)}><i className="fa-solid fa-ban" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="ac-pager">
          <span>
            Showing {filtered.length ? (current - 1) * pageSize + 1 : 0}–{Math.min(current * pageSize, filtered.length)} of {filtered.length}
            {' · '}
            <select className="inv-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}>
              {[10, 25, 50].map((n) => <option key={n} value={n}>{n} / page</option>)}
            </select>
          </span>
          <div className="ac-pager-btns">
            <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><i className="fa-solid fa-chevron-left" /></button>
            <button className="active" disabled>{current} / {pages}</button>
            <button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next page"><i className="fa-solid fa-chevron-right" /></button>
          </div>
        </div>
      </div>

      {/* ---------- view ---------- */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `Invoice ${viewing.invoiceNumber}` : ''}
        width={680}
        footer={viewing && (
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setViewing(null)}>Close</button>
            <button className="ac-btn ac-btn-ghost" onClick={() => { const v = viewing; setViewing(null); setSharing(v) }}><i className="fa-solid fa-share-nodes" /> Share</button>
            <button className="ac-btn ac-btn-primary" onClick={() => downloadInvoicePDF(viewing)}><i className="fa-solid fa-download" /> Download PDF</button>
          </>
        )}
      >
        {viewing && (
          <>
            <dl className="ac-kv">
              <div><dt>Customer</dt><dd>{viewing.customer?.name || '—'}</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={statusOf(viewing)} /></dd></div>
              <div><dt>Invoice date</dt><dd>{formatDate(viewing.date || viewing.createdAt)}</dd></div>
              <div><dt>Due date</dt><dd>{formatDate(viewing.dueDate)}</dd></div>
              <div><dt>Place of supply</dt><dd>{viewing.placeOfSupply || '—'}</dd></div>
              <div><dt>Customer GSTIN</dt><dd>{viewing.customer?.customerGst || '—'}</dd></div>
            </dl>

            <div className="ac-table-wrap">
              <table className="ac-table" style={{ minWidth: 520 }}>
                <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">GST</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {(viewing.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="strong">{it.name}{it.hsnCode && <span className="sub">HSN {it.hsnCode}</span>}</td>
                      <td className="num">{it.quantity}</td>
                      <td className="num">{formatINR(it.price)}</td>
                      <td className="num">{it.gstRate || 0}%</td>
                      <td className="num strong">{formatINR(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="inv-totals">
              <div><span>Taxable value</span><b>{formatINR(viewing.subTotal)}</b></div>
              {viewing.igst > 0
                ? <div><span>IGST</span><b>{formatINR(viewing.igst)}</b></div>
                : <><div><span>CGST</span><b>{formatINR(viewing.cgst)}</b></div><div><span>SGST</span><b>{formatINR(viewing.sgst)}</b></div></>}
              {viewing.additionalCharges > 0 && <div><span>Additional charges</span><b>{formatINR(viewing.additionalCharges)}</b></div>}
              <div className="grand"><span>Total</span><b>{formatINR(viewing.totalAmount)}</b></div>
              <div><span>Received</span><b className="green">{formatINR(viewing.paidAmount)}</b></div>
              <div><span>Balance</span><b className="amber">{formatINR(viewing.balance)}</b></div>
            </div>

            {viewing.payments?.length > 0 && (
              <div>
                <h4 className="inv-sub">Payments</h4>
                <ul className="inv-payments">
                  {viewing.payments.map((p) => (
                    <li key={p._id}>
                      <span>{formatDate(p.date)} · {p.method}{p.note ? ` · ${p.note}` : ''}</span>
                      <b>{formatINR(p.amount)}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* ---------- record payment ---------- */}
      <Modal
        open={!!paying}
        onClose={() => !busy && setPaying(null)}
        title="Record payment"
        footer={
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setPaying(null)} disabled={busy}>Cancel</button>
            <button className="ac-btn ac-btn-primary" onClick={submitPayment} disabled={busy}>{busy ? 'Saving…' : 'Save payment'}</button>
          </>
        }
      >
        {paying && (
          <>
            <p className="inv-hint">
              <b>{paying.invoiceNumber}</b> · {paying.customer?.name} · balance <b>{formatINR(paying.balance)}</b>
            </p>
            <div className="ac-field">
              <label htmlFor="pay-amount">Amount received (₹)</label>
              <input id="pay-amount" type="number" min="0" step="0.01" className="ac-input" value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} autoFocus />
            </div>
            <div className="inv-two">
              <div className="ac-field">
                <label htmlFor="pay-method">Method</label>
                <select id="pay-method" className="ac-select" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                  {METHODS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="ac-field">
                <label htmlFor="pay-date">Date</label>
                <input id="pay-date" type="date" className="ac-input" value={payForm.date} max={today()} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
              </div>
            </div>
            <div className="ac-field">
              <label htmlFor="pay-note">Note (optional)</label>
              <input id="pay-note" className="ac-input" maxLength={200} value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} />
            </div>
          </>
        )}
      </Modal>

      {/* ---------- cancel ---------- */}
      <Modal
        open={!!cancelling}
        onClose={() => !busy && setCancelling(null)}
        title="Cancel this invoice?"
        width={460}
        footer={
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setCancelling(null)} disabled={busy}>Keep invoice</button>
            <button className="ac-btn ac-btn-danger" onClick={confirmCancel} disabled={busy}>{busy ? 'Cancelling…' : 'Cancel invoice'}</button>
          </>
        }
      >
        {cancelling && (
          <p className="inv-hint">
            <b>{cancelling.invoiceNumber}</b> for {cancelling.customer?.name} ({formatINR(cancelling.totalAmount)}) will be marked
            cancelled and removed from your sales figures. The invoice number stays on record so your numbering series has no gaps,
            as GST rules expect.
          </p>
        )}
      </Modal>
      <ComplianceModal open={!!compliance} onClose={() => setCompliance(null)} invoice={compliance} />
      <BankImportModal open={bankOpen} onClose={() => setBankOpen(false)} onDone={loadAllData} />
      <FollowUps open={followOpen} onClose={() => setFollowOpen(false)} onChanged={setFollowCount} />
      <ShareModal open={!!sharing} onClose={() => setSharing(null)} kind="invoice" item={sharing} label="Invoice" />
    </div>
  )
}

export default Sale;
