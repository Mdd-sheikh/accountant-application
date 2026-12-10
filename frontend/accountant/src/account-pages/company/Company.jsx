import React, { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import './Company.css'
import { Context } from '../../context/Context'
import { apiError, authHeaders, fetchPDFBlob, logoHint } from '../../utils/format'
import Modal from '../components/Modal'
import { Lock } from '../components/FeatureGate'
import useFeature from '../../utils/useFeature'

const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/
const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const BANK_EMPTY = { accountName: '', bankName: '', accountNumber: '', ifsc: '', branch: '' }
const REM_EMPTY = { remindersEnabled: false, reminderBeforeDays: 2, reminderOnDue: true, reminderAfterDays: 1, reminderEveryDays: 7, reminderMax: 3 }
const MAX_BANKS = 10

const DESIGNS = [
  { key: 'modern', name: 'Modern', text: 'Colour header band and a clean, rounded layout.' },
  { key: 'classic', name: 'Classic', text: 'Traditional boxed GST invoice with ruled lines.' },
  { key: 'minimal', name: 'Minimal', text: 'Light and airy with thin lines and lots of space.' },
  { key: 'service', name: 'Service', text: 'For freelancers, consultants and agencies: hours, rates and a scope of work.' },
  { key: 'retail', name: 'Retail', text: 'For shops and goods: compact striped rows, item count and a big amount payable.' },
]
const ACCENTS = ['#2a6ef5', '#0f9d6b', '#e8590c', '#7c3aed', '#d6336c', '#0b7285', '#111936']

const EMPTY = {
  compnayName: '', companyGST: '', companyMobileNo: '', companyEmail: '',
  companyAddress: '', companyCity: '', companyPincode: '',
  gstEnabled: true,   // false = this business does not charge GST
}

const maskAcc = (n = '') => (n.length > 4 ? `${'•'.repeat(Math.min(n.length - 4, 8))}${n.slice(-4)}` : n)

// Your companies, a form to add another one (with its logo), and an editor for the selected one.
const Company = () => {
  const { API_URL, companyList, invoices, loadAllData } = useContext(Context)
  const [selectedId, setSelectedId] = useState('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)   // the edit form is closed until the pencil is clicked
  const [viewCo, setViewCo] = useState(null)      // company shown in the eye popup
  const company = companyList?.find((c) => c._id === selectedId) || companyList?.[0] || null
  const showCreate = creating || !companyList?.length

  const [form, setForm] = useState(EMPTY)
  const [logo, setLogo] = useState(null)        // newly picked file
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [design, setDesign] = useState({ pdfTemplate: 'modern', pdfAccent: '#2a6ef5' })
  const [previewing, setPreviewing] = useState(false)
  const [upiId, setUpiId] = useState('')
  const [rem, setRem] = useState(REM_EMPTY)
  const [bankForm, setBankForm] = useState(null)   // null = closed, otherwise the open form (has _id when editing)
  const [bankErr, setBankErr] = useState({})
  const [bankBusy, setBankBusy] = useState(false)
  const [delBank, setDelBank] = useState(null)
  const [delCompany, setDelCompany] = useState(null)
  const remLock = useFeature('reminders')
  const designLock = useFeature('design')
  const fileRef = useRef(null)

  // fill the form from the selected company (or empty it for a new one)
  useEffect(() => {
    setLogo(null); setErrors({}); setBankForm(null)
    if (showCreate) { setForm(EMPTY); setPreview(''); return }
    if (!company) return
    setForm({
      compnayName: company.compnayName || '',
      companyGST: company.companyGST || '',
      companyMobileNo: company.companyMobileNo || '',
      companyEmail: company.companyEmail || '',
      companyAddress: company.companyAddress || '',
      companyCity: company.companyCity || '',
      companyPincode: company.companyPincode || '',
      gstEnabled: company.gstEnabled !== false,
    })
    setPreview(company.companyProfile || '')
    setDesign({ pdfTemplate: company.pdfTemplate || 'modern', pdfAccent: company.pdfAccent || '#2a6ef5' })
    setUpiId(company.upiId || '')
    setRem({
      remindersEnabled: !!company.remindersEnabled, reminderBeforeDays: company.reminderBeforeDays ?? 2, reminderOnDue: company.reminderOnDue ?? true, reminderAfterDays: company.reminderAfterDays ?? 1,
      reminderEveryDays: company.reminderEveryDays ?? 7, reminderMax: company.reminderMax ?? 3,
    })
    // refill only when another company is chosen, not on every reload of the same one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company?._id, showCreate])

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const pickLogo = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast.error('Use a PNG, JPG or WEBP image')
    if (file.size > 2 * 1024 * 1024) return toast.error('Logo must be under 2 MB')
    setLogo(file)
    setPreview(URL.createObjectURL(file))
  }

  const validate = () => {
    const e = {}
    if (!form.compnayName.trim()) e.compnayName = 'Business name is required'
    const gst = form.companyGST.trim().toUpperCase()
    if (form.gstEnabled && gst && !GST_RE.test(gst)) e.companyGST = 'Invalid GSTIN format'
    if (form.companyMobileNo && !/^[6-9]\d{9}$/.test(form.companyMobileNo.trim())) e.companyMobileNo = 'Enter a valid 10-digit mobile number'
    if (form.companyEmail && !/^\S+@\S+\.\S+$/.test(form.companyEmail.trim())) e.companyEmail = 'Enter a valid email'
    if (form.companyPincode && !/^\d{6}$/.test(form.companyPincode.trim())) e.companyPincode = 'Pincode must be 6 digits'
    if (!showCreate && upiId && !UPI_RE.test(upiId.trim())) e.upiId = 'Looks wrong — it should be like name@bank'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = async () => {
    if (!validate()) return
    setBusy(true)
    const values = { ...form, compnayName: form.compnayName.trim(), companyGST: form.companyGST.trim().toUpperCase() }
    try {
      const body = new FormData()
      if (showCreate) {
        Object.entries(values).forEach(([k, v]) => body.append(k, v))
        if (logo) body.append('companyProfile', logo)
        const { data } = await axios.post(`${API_URL}/company/create`, body, authHeaders())
        toast.success('Company created')
        setCreating(false); setEditing(false)
        if (data.company?._id) setSelectedId(data.company._id)
      } else {
        // the design is saved on its own as soon as it is picked; plans without the design tool never send it
        Object.entries({ ...values, ...(designLock.locked ? {} : design), upiId: upiId.trim(), ...rem }).forEach(([k, v]) => body.append(k, v))
        if (logo) body.append('companyProfile', logo)
        await axios.put(`${API_URL}/company/update/${company._id}`, body, authHeaders())
        toast.success('Company updated')
      }
      setLogo(null)
      await loadAllData()
    } catch (err) {
      toast.error(apiError(err, 'Could not save company'))
    } finally {
      setBusy(false)
    }
  }

  // A picked design (template or colour) is saved by itself a moment later, so the next download uses it.
  // Before this it needed "Save changes", and a colour picked without saving was ignored in the PDF.
  const savedTemplate = company?.pdfTemplate || 'modern'
  const savedAccent = (company?.pdfAccent || '#2a6ef5').toLowerCase()
  const [designSaving, setDesignSaving] = useState(false)
  useEffect(() => {
    if (showCreate || !company || designLock.locked) return undefined
    if (design.pdfTemplate === savedTemplate && design.pdfAccent.toLowerCase() === savedAccent) return undefined
    const t = setTimeout(async () => {
      setDesignSaving(true)
      try {
        const body = new FormData()
        body.append('pdfTemplate', design.pdfTemplate)
        body.append('pdfAccent', design.pdfAccent.toLowerCase())
        await axios.put(`${API_URL}/company/update/${company._id}`, body, authHeaders())
        toast.success('Invoice design saved')
        await loadAllData()
      } catch (err) {
        toast.error(apiError(err, 'Could not save the invoice design'))
      } finally { setDesignSaving(false) }
    }, 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design.pdfTemplate, design.pdfAccent, company?._id, savedTemplate, savedAccent, showCreate, designLock.locked])

  const removeCompany = async () => {
    setBusy(true)
    try {
      await axios.delete(`${API_URL}/company/delete/${delCompany._id}`, authHeaders())
      toast.success('Company deleted')
      setDelCompany(null); setSelectedId(''); setEditing(false)
      await loadAllData()
    } catch (err) { toast.error(apiError(err, 'Could not delete company')) } finally { setBusy(false) }
  }

  /* ---------- bank accounts: saved straight away, one at a time ---------- */
  const openBank = (b) => { setBankErr({}); setBankForm(b ? { ...b } : { ...BANK_EMPTY }) }
  const setBank = (k, v) => setBankForm((f) => ({ ...f, [k]: v }))

  const saveBank = async () => {
    const f = bankForm
    const e = {}
    if (!(f.bankName || '').trim()) e.bankName = 'Enter the bank name'
    if (!/^\d{6,18}$/.test((f.accountNumber || '').trim())) e.accountNumber = 'Use 6–18 digits'
    if (!IFSC_RE.test((f.ifsc || '').trim().toUpperCase())) e.ifsc = 'Looks wrong — for example HDFC0001234'
    setBankErr(e)
    if (Object.keys(e).length) return
    setBankBusy(true)
    try {
      const payload = { accountName: f.accountName, bankName: f.bankName, accountNumber: f.accountNumber, ifsc: f.ifsc, branch: f.branch }
      if (f._id) await axios.put(`${API_URL}/company/${company._id}/bank/${f._id}`, payload, authHeaders())
      else await axios.post(`${API_URL}/company/${company._id}/bank`, payload, authHeaders())
      toast.success(f._id ? 'Bank account updated' : 'Bank account added')
      setBankForm(null)
      await loadAllData()
    } catch (err) { toast.error(apiError(err, 'Could not save the bank account')) } finally { setBankBusy(false) }
  }

  const removeBank = async () => {
    setBankBusy(true)
    try {
      await axios.delete(`${API_URL}/company/${company._id}/bank/${delBank._id}`, authHeaders())
      toast.success('Bank account removed')
      setDelBank(null)
      await loadAllData()
    } catch (err) { toast.error(apiError(err, 'Could not remove the bank account')) } finally { setBankBusy(false) }
  }

  // render the newest invoice with the chosen design (even before saving it)
  const preview_ = async () => {
    const inv = invoices?.[0]
    if (!inv) return toast.info('Create an invoice first — the preview uses your latest one.')
    const win = window.open('', '_blank')
    setPreviewing(true)
    try {
      const q = `?template=${design.pdfTemplate}&accent=${encodeURIComponent(design.pdfAccent)}`
      const { blob, logo } = await fetchPDFBlob(axios, `${API_URL}/invoice/get/invoicepdf/${inv._id}${q}`)
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      if (win) win.location.href = url
      else window.location.href = url
      const hint = logoHint(logo)
      if (hint) toast.info(hint, { autoClose: 8000 })
    } catch (err) {
      win?.close()
      toast.error(err.message)
    } finally { setPreviewing(false) }
  }

  const field = (name, label, props = {}) => (
    <div className="ac-field">
      <label htmlFor={`co-${name}`}>{label}</label>
      <input id={`co-${name}`} name={name} className="ac-input" value={form[name]} onChange={set} {...props} />
      {errors[name] && <small className="ac-error">{errors[name]}</small>}
    </div>
  )

  const logoCard = (
    <div className="ac-card co-logo-card">
      <h2>Company logo</h2>
      <div className="co-logo">
        {preview ? <img src={preview} alt="Company logo" /> : <i className="fa-solid fa-building" />}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickLogo} />
      <button type="button" className="ac-btn ac-btn-ghost" onClick={() => fileRef.current?.click()}>
        <i className="fa-solid fa-upload" /> {preview ? 'Change logo' : 'Upload logo'}
      </button>
      <small>PNG, JPG or WEBP · max 2 MB. Printed on your invoices.</small>
    </div>
  )

  const detailsCard = (
    <div className="ac-card">
      <h2 className="co-h">Business details</h2>
      <div className="ac-form-grid">
        <div className="span-2">{field('compnayName', 'Business name *', { placeholder: 'Registered business name' })}</div>
        <div className="span-2 co-gst-toggle">
          <label className="co-switch">
            <input type="checkbox" checked={form.gstEnabled} onChange={(e) => setForm({ ...form, gstEnabled: e.target.checked })} />
            <span aria-hidden="true" />
            <b>{form.gstEnabled ? 'With GST' : 'Without GST'}</b>
          </label>
          <small className="co-sub">{form.gstEnabled ? 'Invoices charge GST (CGST + SGST or IGST).' : 'This business does not charge GST. Its invoices show no GST and no GSTIN.'}</small>
        </div>
        {form.gstEnabled && <div className="span-2">{field('companyGST', 'GSTIN', { placeholder: '15-character GSTIN', maxLength: 15, style: { textTransform: 'uppercase' } })}</div>}
        {field('companyMobileNo', 'Mobile', { inputMode: 'numeric', maxLength: 10, placeholder: '10-digit mobile' })}
        {field('companyEmail', 'Email', { type: 'email', placeholder: 'billing@company.com' })}
        <div className="span-2">{field('companyAddress', 'Address', { placeholder: 'Street, area' })}</div>
        {field('companyCity', 'City')}
        {field('companyPincode', 'Pincode', { inputMode: 'numeric', maxLength: 6 })}
      </div>
    </div>
  )

  return (
    <div className="company">
      <div className="ac-page-head">
        <div>
          <h1>{showCreate ? (companyList?.length ? 'Add a company' : 'Set up your company') : 'Companies'}</h1>
          <p>{showCreate ? 'Add the business details and your logo. They appear on every invoice you issue.' : 'These details appear on every invoice you issue.'}</p>
        </div>
        {!showCreate && (
          <div className="ac-actions">
            <button className="ac-btn ac-btn-ghost" onClick={() => { setEditing(false); setCreating(true) }}><i className="fa-solid fa-plus" /> Add company</button>
            {editing && <button className="ac-btn ac-btn-primary" data-guide="company-save" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>}
          </div>
        )}
      </div>

      {/* ---------- your companies ---------- */}
      {!!companyList?.length && (
        <section className="co-list-wrap" aria-label="Your companies">
          <div className="co-list-head">
            <h2>Your companies <span className="ac-badge ac-badge-blue">{companyList.length}</span></h2>
            <small>{showCreate ? 'Adding a new company' : 'Click the eye to see a company, or the pencil to edit it.'}</small>
          </div>
          <div className="co-list">
            {companyList.map((c) => {
              const on = !showCreate && editing && company?._id === c._id
              const banks = c.bankAccounts?.length || 0
              return (
                <div key={c._id} className={`co-item ${on ? 'active' : ''}`}>
                  <span className="co-item-logo">{c.companyProfile ? <img src={c.companyProfile} alt="" /> : <i className="fa-solid fa-building" />}</span>
                  <span className="co-item-text">
                    <b>{c.compnayName || 'Untitled company'}</b>
                    <small>{c.gstEnabled === false ? 'Without GST' : (c.companyGST || 'No GSTIN')}{c.companyCity ? ` · ${c.companyCity}` : ''}</small>
                    <small><i className="fa-solid fa-building-columns" /> {banks} bank account{banks === 1 ? '' : 's'}</small>
                  </span>
                  <span className="co-item-act">
                    <button type="button" className="ac-icon-btn" title="View" aria-label={`View ${c.compnayName || 'company'}`} onClick={() => setViewCo(c)}><i className="fa-regular fa-eye" /></button>
                    <button type="button" className="ac-icon-btn" title="Edit" aria-label={`Edit ${c.compnayName || 'company'}`} onClick={() => { setCreating(false); setSelectedId(c._id); setEditing(true) }}><i className="fa-solid fa-pen" /></button>
                  </span>
                </div>
              )
            })}
            <button type="button" className={`co-item co-item-add ${showCreate ? 'active' : ''}`} onClick={() => { setEditing(false); setCreating(true) }}>
              <i className="fa-solid fa-plus" /> <b>Add company</b>
            </button>
          </div>
        </section>
      )}

      {showCreate ? (
        <>
          {/* new company: inputs and logo upload, then the create button below the form */}
          <div className="co-grid">
            {logoCard}
            {detailsCard}
          </div>
          <div className="co-create-bar">
            {!!companyList?.length && <button className="ac-btn ac-btn-ghost" onClick={() => setCreating(false)} disabled={busy}>Cancel</button>}
            <button className="ac-btn ac-btn-primary" data-guide="company-save" onClick={save} disabled={busy}>{busy ? 'Creating…' : 'Create company'}</button>
          </div>
          <p className="co-sub co-note">After creating the company you can add its bank accounts, invoice design and payment reminders.</p>
        </>
      ) : editing && company && (
        <>
          <div className="co-grid">
            {logoCard}
            {detailsCard}
          </div>

          {/* ---------- bank details ---------- */}
          <div className="ac-card co-pay" id="bank-details">
            <div className="co-bank-head">
              <div>
                <h2>Bank details</h2>
                <p className="co-sub">Shown on your invoices so customers know where to pay. The first account is the main one.</p>
              </div>
              {!bankForm && (company.bankAccounts?.length || 0) < MAX_BANKS && (
                <button className="ac-btn ac-btn-primary" onClick={() => openBank()}><i className="fa-solid fa-plus" /> Add bank account</button>
              )}
            </div>

            {!company.bankAccounts?.length && !bankForm && (
              <div className="co-bank-empty"><i className="fa-solid fa-building-columns" /><span>No bank account added yet.</span></div>
            )}

            <div className="co-banks">
              {(company.bankAccounts || []).map((b, i) => (
                <div className="co-bank" key={b._id}>
                  <div className="co-bank-ico"><i className="fa-solid fa-building-columns" /></div>
                  <div className="co-bank-info">
                    <b>{b.bankName} {i === 0 && <span className="ac-badge ac-badge-green">Main</span>}</b>
                    <span>{b.accountName || company.compnayName}</span>
                    <span>A/c {maskAcc(b.accountNumber)} · IFSC {b.ifsc}{b.branch ? ` · ${b.branch}` : ''}</span>
                  </div>
                  <div className="co-bank-act">
                    <button className="ac-icon-btn" title="Edit" aria-label={`Edit ${b.bankName}`} onClick={() => openBank({ ...b })}><i className="fa-solid fa-pen" /></button>
                    <button className="ac-icon-btn danger" title="Remove" aria-label={`Remove ${b.bankName}`} onClick={() => setDelBank(b)}><i className="fa-solid fa-trash" /></button>
                  </div>
                </div>
              ))}
            </div>

            {bankForm && (
              <div className="co-bank-form">
                <h3>{bankForm._id ? 'Edit bank account' : 'New bank account'}</h3>
                <div className="ac-form-grid">
                  <div className="ac-field"><label htmlFor="bk-name">Account holder</label><input id="bk-name" className="ac-input" placeholder={company.compnayName || 'Name on the account'} value={bankForm.accountName || ''} onChange={(e) => setBank('accountName', e.target.value)} /></div>
                  <div className="ac-field"><label htmlFor="bk-bank">Bank name *</label><input id="bk-bank" className="ac-input" placeholder="e.g. HDFC Bank" value={bankForm.bankName || ''} onChange={(e) => setBank('bankName', e.target.value)} />{bankErr.bankName && <small className="ac-error">{bankErr.bankName}</small>}</div>
                  <div className="ac-field"><label htmlFor="bk-acc">Account number *</label><input id="bk-acc" className="ac-input" inputMode="numeric" value={bankForm.accountNumber || ''} onChange={(e) => setBank('accountNumber', e.target.value.replace(/\D/g, ''))} />{bankErr.accountNumber && <small className="ac-error">{bankErr.accountNumber}</small>}</div>
                  <div className="ac-field"><label htmlFor="bk-ifsc">IFSC *</label><input id="bk-ifsc" className="ac-input" maxLength={11} style={{ textTransform: 'uppercase' }} value={bankForm.ifsc || ''} onChange={(e) => setBank('ifsc', e.target.value)} />{bankErr.ifsc && <small className="ac-error">{bankErr.ifsc}</small>}</div>
                  <div className="ac-field span-2"><label htmlFor="bk-branch">Branch (optional)</label><input id="bk-branch" className="ac-input" value={bankForm.branch || ''} onChange={(e) => setBank('branch', e.target.value)} /></div>
                </div>
                <div className="co-bank-form-act">
                  <button className="ac-btn ac-btn-ghost" onClick={() => setBankForm(null)} disabled={bankBusy}>Cancel</button>
                  <button className="ac-btn ac-btn-primary" onClick={saveBank} disabled={bankBusy}>{bankBusy ? 'Saving…' : bankForm._id ? 'Save account' : 'Add bank details'}</button>
                </div>
              </div>
            )}

            <div className="ac-field co-upi">
              <label htmlFor="pay-upi">UPI ID (optional)</label>
              <input id="pay-upi" className="ac-input" placeholder="yourname@bank" value={upiId} onChange={(e) => setUpiId(e.target.value.trim())} />
              {errors.upiId && <small className="ac-error">{errors.upiId}</small>}
              <small className="co-sub">Becomes a scannable UPI QR code on your invoices. Click "Save changes" to keep it.</small>
            </div>
          </div>

          {/* ---------- invoice design ---------- */}
          <div className="ac-card co-design">
            <div className="co-design-head">
              <div>
                <h2>Invoice design <Lock feature="design" /></h2>
                <p>How your invoices, quotations and other documents look as PDFs.</p>
              </div>
              <button className="ac-btn ac-btn-ghost" onClick={() => (designLock.locked ? designLock.unlock() : preview_())} disabled={previewing}>
                <i className="fa-regular fa-eye" /> {previewing ? 'Preparing…' : 'Preview with my latest invoice'}
              </button>
            </div>

            <div className="co-designs" role="radiogroup" aria-label="Invoice design">
              {DESIGNS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  role="radio"
                  aria-checked={design.pdfTemplate === d.key}
                  className={`co-design-card ${design.pdfTemplate === d.key ? 'active' : ''}`}
                  onClick={() => (designLock.locked ? designLock.unlock() : setDesign({ ...design, pdfTemplate: d.key }))}
                  style={{ '--acc': design.pdfAccent }}
                >
                  <div className={`co-thumb co-thumb-${d.key}`} aria-hidden="true">
                    <i className="t1" /><i className="t2" /><i className="t3" /><i className="t4" /><i className="t5" />
                  </div>
                  <b>{d.name}</b>
                  <span>{d.text}</span>
                  {design.pdfTemplate === d.key && <em><i className="fa-solid fa-check" /> Selected</em>}
                </button>
              ))}
            </div>

            <div className="co-accent">
              <label htmlFor="co-accent-input">Brand colour</label>
              <div className="co-swatches">
                {ACCENTS.map((c) => (
                  <button key={c} type="button" className={design.pdfAccent === c ? 'on' : ''} style={{ background: c }} aria-label={`Use ${c}`} onClick={() => (designLock.locked ? designLock.unlock() : setDesign({ ...design, pdfAccent: c }))} />
                ))}
                <input id="co-accent-input" type="color" value={design.pdfAccent} onChange={(e) => (designLock.locked ? designLock.unlock() : setDesign({ ...design, pdfAccent: e.target.value }))} aria-label="Custom colour" />
              </div>
              <small className="co-autosave" aria-live="polite">
                {designSaving ? 'Saving your design…' : (design.pdfTemplate !== savedTemplate || design.pdfAccent.toLowerCase() !== savedAccent) ? 'Saving…' : <><i className="fa-solid fa-circle-check" /> Your design is saved automatically. Every invoice you download uses it.</>}
              </small>
            </div>
          </div>

          {/* ---------- reminders ---------- */}
          <div className="ac-card co-pay">
            <div className="co-rem-head">
              <div>
                <h2>Automatic payment reminders <Lock feature="reminders" /></h2>
                <p className="co-sub">Set it once and forget it: customers get a polite email before the due date, on the day, and when they are late. Needs email set up on the server and the customer's email address.</p>
              </div>
              <label className="co-switch">
                <input type="checkbox" checked={rem.remindersEnabled && !remLock.locked} onChange={(e) => (remLock.locked ? remLock.unlock() : setRem({ ...rem, remindersEnabled: e.target.checked }))} />
                <span aria-hidden="true" />
                <b>{rem.remindersEnabled && !remLock.locked ? 'On' : 'Off'}</b>
              </label>
            </div>
            {rem.remindersEnabled && !remLock.locked && (
              <div className="ac-form-grid co-rem">
                <div className="ac-field"><label htmlFor="rem-b">Heads-up before due date (days, 0 = off)</label><input id="rem-b" type="number" min="0" max="30" className="ac-input" value={rem.reminderBeforeDays} onChange={(e) => setRem({ ...rem, reminderBeforeDays: e.target.value })} /></div>
                <div className="ac-field"><label>On the due date</label>
                  <label className="de-check"><input type="checkbox" checked={!!rem.reminderOnDue} onChange={(e) => setRem({ ...rem, reminderOnDue: e.target.checked })} /> Send a reminder that day</label>
                </div>
                <div className="ac-field"><label htmlFor="rem-a">First reminder (days after due date)</label><input id="rem-a" type="number" min="0" max="60" className="ac-input" value={rem.reminderAfterDays} onChange={(e) => setRem({ ...rem, reminderAfterDays: e.target.value })} /></div>
                <div className="ac-field"><label htmlFor="rem-e">Then repeat every (days)</label><input id="rem-e" type="number" min="1" max="60" className="ac-input" value={rem.reminderEveryDays} onChange={(e) => setRem({ ...rem, reminderEveryDays: e.target.value })} /></div>
                <div className="ac-field"><label htmlFor="rem-m">Stop after (reminders)</label><input id="rem-m" type="number" min="1" max="10" className="ac-input" value={rem.reminderMax} onChange={(e) => setRem({ ...rem, reminderMax: e.target.value })} /></div>
              </div>
            )}
            <small className="co-sub">Click "Save changes" to keep these settings.</small>
          </div>

          <div className="co-create-bar co-bottom-bar">
            <button className="ac-btn ac-btn-ghost co-delete" onClick={() => setDelCompany(company)} disabled={companyList.length < 2} title={companyList.length < 2 ? 'You need at least one company' : ''}>
              <i className="fa-solid fa-trash" /> Delete company
            </button>
            <button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </>
      )}

      <Modal open={!!viewCo} onClose={() => setViewCo(null)} title={viewCo?.compnayName || 'Company'} width={520}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setViewCo(null)}>Close</button><button className="ac-btn ac-btn-primary" onClick={() => { const id = viewCo._id; setViewCo(null); setCreating(false); setSelectedId(id); setEditing(true) }}><i className="fa-solid fa-pen" /> Edit</button></>}>
        {viewCo && (
          <div className="co-view">
            <div className="co-view-logo">{viewCo.companyProfile ? <img src={viewCo.companyProfile} alt="Company logo" /> : <i className="fa-solid fa-building" />}</div>
            <dl>
              <div><dt>Business name</dt><dd>{viewCo.compnayName || '-'}</dd></div>
              <div><dt>GST</dt><dd>{viewCo.gstEnabled === false ? 'Without GST' : `With GST${viewCo.companyGST ? ` · ${viewCo.companyGST}` : ' · no GSTIN added'}`}</dd></div>
              <div><dt>Mobile</dt><dd>{viewCo.companyMobileNo || '-'}</dd></div>
              <div><dt>Email</dt><dd>{viewCo.companyEmail || '-'}</dd></div>
              <div><dt>Address</dt><dd>{[viewCo.companyAddress, viewCo.companyCity, viewCo.companyPincode].filter(Boolean).join(', ') || '-'}</dd></div>
              <div><dt>UPI ID</dt><dd>{viewCo.upiId || '-'}</dd></div>
              <div><dt>Bank accounts</dt><dd>{viewCo.bankAccounts?.length
                ? viewCo.bankAccounts.map((b) => <span key={b._id} className="co-view-bank">{b.bankName} · A/c {maskAcc(b.accountNumber)} · {b.ifsc}</span>)
                : 'None added'}</dd></div>
            </dl>
          </div>
        )}
      </Modal>

      <Modal open={!!delBank} onClose={() => !bankBusy && setDelBank(null)} title="Remove this bank account?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setDelBank(null)}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={removeBank} disabled={bankBusy}>{bankBusy ? 'Removing…' : 'Remove'}</button></>}>
        <p>{delBank?.bankName} · {maskAcc(delBank?.accountNumber)} will no longer be shown on new invoices.</p>
      </Modal>

      <Modal open={!!delCompany} onClose={() => !busy && setDelCompany(null)} title="Delete this company?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setDelCompany(null)}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={removeCompany} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button></>}>
        <p>{delCompany?.compnayName} will be removed. Companies that have already issued invoices or documents cannot be deleted.</p>
      </Modal>
    </div>
  )
}

export default Company
