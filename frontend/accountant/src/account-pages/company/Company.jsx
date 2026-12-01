import React, { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import './Company.css'
import { Context } from '../../context/Context'
import { authHeaders, fetchPDFBlob, logoHint } from '../../utils/format'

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
        Object.entries({ ...values, ...design }).forEach(([k, v]) => body.append(k, v))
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
          <button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>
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
            <h2>Invoice design</h2>
            <p>How your invoices, quotations and other documents look as PDFs.</p>
          </div>
          <button className="ac-btn ac-btn-ghost" onClick={preview_} disabled={previewing}>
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
              onClick={() => setDesign({ ...design, pdfTemplate: d.key })}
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
              <button key={c} type="button" className={design.pdfAccent === c ? 'on' : ''} style={{ background: c }} aria-label={`Use ${c}`} onClick={() => setDesign({ ...design, pdfAccent: c })} />
            ))}
            <input id="co-accent-input" type="color" value={design.pdfAccent} onChange={(e) => setDesign({ ...design, pdfAccent: e.target.value })} aria-label="Custom colour" />
          </div>
          <small>{company ? 'Click "Save changes" at the top to keep your design.' : 'Create your company first, then your design can be saved.'}</small>
        </div>
      </div>
    </div>
  )
}

export default Company
