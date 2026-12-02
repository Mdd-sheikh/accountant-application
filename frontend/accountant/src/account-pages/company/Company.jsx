import React, { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import './Company.css'
import { Context } from '../../context/Context'
import { authHeaders, fetchPDFBlob, logoHint } from '../../utils/format'

const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/
const PAY_EMPTY = { upiId: '', bankAccountName: '', bankName: '', bankAccountNumber: '', bankIfsc: '', bankBranch: '' }
import { Lock } from '../components/FeatureGate'
import useFeature from '../../utils/useFeature'
const REM_EMPTY = { remindersEnabled: false, reminderBeforeDays: 2, reminderOnDue: true, reminderAfterDays: 1, reminderEveryDays: 7, reminderMax: 3 }
const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

const DESIGNS = [
  { key: 'modern', name: 'Modern', text: 'Colour header band and a clean, rounded layout.' },
  { key: 'classic', name: 'Classic', text: 'Traditional boxed GST invoice with ruled lines.' },
  { key: 'minimal', name: 'Minimal', text: 'Light and airy with thin lines and lots of space.' },
]
const ACCENTS = ['#2a6ef5', '#0f9d6b', '#e8590c', '#7c3aed', '#d6336c', '#0b7285', '#111936']

const EMPTY = {
  compnayName: '', companyGST: '', companyMobileNo: '', companyEmail: '',
  companyAddress: '', companyCity: '', companyPincode: '',
}

// Create the business profile once, then edit it (logo included) any time.
const Company = () => {
  const { API_URL, companyList, invoices, loadAllData } = useContext(Context)
  const company = companyList?.[0] || null

  const [form, setForm] = useState(EMPTY)
  const [logo, setLogo] = useState(null)        // newly picked file
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [design, setDesign] = useState({ pdfTemplate: 'modern', pdfAccent: '#2a6ef5' })
  const [previewing, setPreviewing] = useState(false)
  const [pay, setPay] = useState(PAY_EMPTY)
  const [rem, setRem] = useState(REM_EMPTY)
  const remLock = useFeature('reminders')
  const designLock = useFeature('design')
  const fileRef = useRef(null)

  // fill the form from the saved company
  useEffect(() => {
    if (!company) return
    setForm({
      compnayName: company.compnayName || '',
      companyGST: company.companyGST || '',
      companyMobileNo: company.companyMobileNo || '',
      companyEmail: company.companyEmail || '',
      companyAddress: company.companyAddress || '',
      companyCity: company.companyCity || '',
      companyPincode: company.companyPincode || '',
    })
    setPreview(company.companyProfile || '')
    setDesign({ pdfTemplate: company.pdfTemplate || 'modern', pdfAccent: company.pdfAccent || '#2a6ef5' })
    setPay({
      upiId: company.upiId || '', bankAccountName: company.bankAccountName || '', bankName: company.bankName || '',
      bankAccountNumber: company.bankAccountNumber || '', bankIfsc: company.bankIfsc || '', bankBranch: company.bankBranch || '',
    })
    setRem({
      remindersEnabled: !!company.remindersEnabled, reminderBeforeDays: company.reminderBeforeDays ?? 2, reminderOnDue: company.reminderOnDue ?? true, reminderAfterDays: company.reminderAfterDays ?? 1,
      reminderEveryDays: company.reminderEveryDays ?? 7, reminderMax: company.reminderMax ?? 3,
    })
  }, [company])

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const pickLogo = (e) => {
    const file = e.target.files?.[0]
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
    if (gst && !GST_RE.test(gst)) e.companyGST = 'Invalid GSTIN format'
    if (form.companyMobileNo && !/^[6-9]\d{9}$/.test(form.companyMobileNo.trim())) e.companyMobileNo = 'Enter a valid 10-digit mobile number'
    if (form.companyEmail && !/^\S+@\S+\.\S+$/.test(form.companyEmail.trim())) e.companyEmail = 'Enter a valid email'
    if (form.companyPincode && !/^\d{6}$/.test(form.companyPincode.trim())) e.companyPincode = 'Pincode must be 6 digits'
    if (pay.upiId && !UPI_RE.test(pay.upiId.trim())) e.upiId = 'Looks wrong — it should be like name@bank'
    if (pay.bankIfsc && !IFSC_RE.test(pay.bankIfsc.trim().toUpperCase())) e.bankIfsc = 'Looks wrong — for example HDFC0001234'
    if (pay.bankAccountNumber && !/^\d{6,18}$/.test(pay.bankAccountNumber.trim())) e.bankAccountNumber = 'Use 6–18 digits'
    if ((pay.bankAccountNumber && !pay.bankIfsc) || (!pay.bankAccountNumber && pay.bankIfsc)) e.bankIfsc = e.bankIfsc || 'Enter both the account number and IFSC'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = async () => {
    if (!validate()) return
    setBusy(true)
    const values = { ...form, compnayName: form.compnayName.trim(), companyGST: form.companyGST.trim().toUpperCase() }
    try {
      if (!company) {
        await axios.post(`${API_URL}/company/create`, values, authHeaders())
        toast.success('Company created')
      } else {
        const body = new FormData()
        Object.entries({ ...values, ...design, ...pay, bankIfsc: pay.bankIfsc.trim().toUpperCase(), ...rem }).forEach(([k, v]) => body.append(k, v))
        if (logo) body.append('companyProfile', logo)
        await axios.put(`${API_URL}/company/update`, body, authHeaders())
        toast.success('Company updated')
      }
      setLogo(null)
      await loadAllData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save company')
    } finally {
      setBusy(false)
    }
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

  return (
    <div className="company">
      <div className="ac-page-head">
        <div>
          <h1>{company ? 'Company profile' : 'Set up your company'}</h1>
          <p>These details appear on every invoice you issue.</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-primary" data-guide="company-save" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : company ? 'Save changes' : 'Create company'}
          </button>
        </div>
      </div>

      <div className="co-grid">
        <div className="ac-card co-logo-card">
          <h2>Logo</h2>
          <div className="co-logo">
            {preview ? <img src={preview} alt="Company logo" /> : <i className="fa-solid fa-building" />}
          </div>
          {company ? (
            <>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickLogo} />
              <button className="ac-btn ac-btn-ghost" onClick={() => fileRef.current?.click()}>
                <i className="fa-solid fa-upload" /> {preview ? 'Change logo' : 'Upload logo'}
              </button>
              <small>PNG, JPG or WEBP · max 2 MB</small>
            </>
          ) : (
            <small>Save your company first, then you can upload a logo.</small>
          )}
        </div>

        <div className="ac-card">
          <h2 className="co-h">Business details</h2>
          <div className="ac-form-grid">
            <div className="span-2">{field('compnayName', 'Business name *', { placeholder: 'Registered business name' })}</div>
            <div className="span-2">{field('companyGST', 'GSTIN', { placeholder: '15-character GSTIN', maxLength: 15, style: { textTransform: 'uppercase' } })}</div>
            {field('companyMobileNo', 'Mobile', { inputMode: 'numeric', maxLength: 10, placeholder: '10-digit mobile' })}
            {field('companyEmail', 'Email', { type: 'email', placeholder: 'billing@company.com' })}
            <div className="span-2">{field('companyAddress', 'Address', { placeholder: 'Street, area' })}</div>
            {field('companyCity', 'City')}
            {field('companyPincode', 'Pincode', { inputMode: 'numeric', maxLength: 6 })}
          </div>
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
          <small>{company ? 'Click "Save changes" at the top to keep your design.' : 'Create your company first, then your design can be saved.'}</small>
        </div>
      </div>

      {/* ---------- get paid ---------- */}
      <div className="ac-card co-pay">
        <h2>Get paid faster</h2>
        <p className="co-sub">Shown on your invoices as a UPI QR code and bank details, and on the page your customer opens from a link.</p>
        <div className="ac-form-grid">
          <div className="ac-field span-2">
            <label htmlFor="pay-upi">UPI ID</label>
            <input id="pay-upi" className="ac-input" placeholder="yourname@bank" value={pay.upiId} onChange={(e) => setPay({ ...pay, upiId: e.target.value.trim() })} />
            {errors.upiId && <small className="ac-error">{errors.upiId}</small>}
          </div>
          <div className="ac-field"><label htmlFor="pay-name">Account holder</label><input id="pay-name" className="ac-input" value={pay.bankAccountName} onChange={(e) => setPay({ ...pay, bankAccountName: e.target.value })} /></div>
          <div className="ac-field"><label htmlFor="pay-bank">Bank name</label><input id="pay-bank" className="ac-input" value={pay.bankName} onChange={(e) => setPay({ ...pay, bankName: e.target.value })} /></div>
          <div className="ac-field">
            <label htmlFor="pay-acc">Account number</label>
            <input id="pay-acc" className="ac-input" inputMode="numeric" value={pay.bankAccountNumber} onChange={(e) => setPay({ ...pay, bankAccountNumber: e.target.value.replace(/\D/g, '') })} />
            {errors.bankAccountNumber && <small className="ac-error">{errors.bankAccountNumber}</small>}
          </div>
          <div className="ac-field">
            <label htmlFor="pay-ifsc">IFSC</label>
            <input id="pay-ifsc" className="ac-input" maxLength={11} style={{ textTransform: 'uppercase' }} value={pay.bankIfsc} onChange={(e) => setPay({ ...pay, bankIfsc: e.target.value })} />
            {errors.bankIfsc && <small className="ac-error">{errors.bankIfsc}</small>}
          </div>
          <div className="ac-field span-2"><label htmlFor="pay-branch">Branch (optional)</label><input id="pay-branch" className="ac-input" value={pay.bankBranch} onChange={(e) => setPay({ ...pay, bankBranch: e.target.value })} /></div>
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
        <small className="co-sub">{company ? 'Click "Save changes" at the top to keep these settings.' : 'Create your company first, then these can be saved.'}</small>
      </div>
    </div>
  )
}

export default Company
