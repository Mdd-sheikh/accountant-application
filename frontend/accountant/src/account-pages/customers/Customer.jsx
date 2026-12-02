import React, { useContext, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Customer.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import ImportCSV from "../components/ImportCSV";
import { authHeaders, formatINR, formatINRWhole } from "../../utils/format";

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const EMPTY = {
  name: "", email: "", phone: "", gstNumber: "", notes: "",
  address: { line1: "", city: "", state: "", pincode: "" },
  bankDetails: { bankName: "", accountNumber: "", ifscCode: "" },
};

const Customer = () => {
  const { API_URL, UserCustomerData, invoices, loadAllData } = useContext(Context);
  const navigate = useNavigate();

  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null); // null closed · "new" · id
  const [deleting, setDeleting] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [fetchingGst, setFetchingGst] = useState(false);
  const [importing, setImporting] = useState(false);

  // phones (Chrome on Android) can hand over chosen contacts, so nobody has to type names and numbers
  const canPickContacts = typeof navigator !== "undefined" && "contacts" in navigator && "ContactsManager" in window;
  const [pickingContacts, setPickingContacts] = useState(false);
  const pickContacts = async () => {
    try {
      const picked = await navigator.contacts.select(["name", "tel", "email"], { multiple: true });
      if (!picked.length) return;
      setPickingContacts(true);
      let added = 0, skipped = 0;
      for (const c of picked) {
        const name = String(c.name?.[0] || "").trim();
        const phone = String(c.tel?.[0] || "").replace(/\D/g, "").slice(-10);
        if (!name) { skipped += 1; continue; }
        try {
          await axios.post(`${API_URL}/customer/create`, { name, phone: /^[6-9]\d{9}$/.test(phone) ? phone : "", email: String(c.email?.[0] || "").trim() }, authHeaders());
          added += 1;
        } catch { skipped += 1; }
      }
      toast.success(`${added} customer${added === 1 ? "" : "s"} added${skipped ? `, ${skipped} skipped` : ""}`);
      await loadAllData();
    } catch (err) {
      if (err?.name !== "AbortError") toast.error("Could not read your contacts");
    } finally { setPickingContacts(false); }
  };

  // billed / outstanding per customer, computed from the invoices already loaded
  const ledger = useMemo(() => {
    const map = {};
    invoices.forEach((inv) => {
      if (inv.displayStatus === "cancelled") return;
      const key = String(inv.customer?.customerId || inv.customer?.name);
      const row = map[key] || (map[key] = { billed: 0, balance: 0, count: 0 });
      row.billed += inv.totalAmount || 0;
      row.balance += inv.balance || 0;
      row.count += 1;
    });
    return map;
  }, [invoices]);

  const rowFor = (c) => ledger[String(c._id)] || ledger[String(c.name)] || { billed: 0, balance: 0, count: 0 };

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return UserCustomerData;
    return UserCustomerData.filter((c) =>
      [c.name, c.phone, c.email, c.gstNumber].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [UserCustomerData, search]);

  const totalOutstanding = UserCustomerData.reduce((s, c) => s + rowFor(c).balance, 0);

  // ---------- form helpers ----------
  const openNew = () => { setForm(EMPTY); setErrors({}); setEditingId("new"); };
  const openEdit = (c) => {
    setForm({
      ...EMPTY, ...c,
      address: { ...EMPTY.address, ...(c.address || {}) },
      bankDetails: { ...EMPTY.bankDetails, ...(c.bankDetails || {}) },
      notes: c.notes || "", gstNumber: c.gstNumber || "", phone: c.phone || "", email: c.email || "",
    });
    setErrors({});
    setEditingId(c._id);
  };

  const setTop = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const setNested = (group) => (e) => setForm({ ...form, [group]: { ...form[group], [e.target.name]: e.target.value } });

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.trim())) e.phone = "Enter a valid 10-digit mobile number";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email";
    if (form.gstNumber && !GSTIN_RE.test(form.gstNumber.trim().toUpperCase())) e.gstNumber = "Invalid GSTIN format";
    if (form.address.pincode && !/^\d{6}$/.test(form.address.pincode.trim())) e.pincode = "Pincode must be 6 digits";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const fetchGST = async () => {
    const gstin = form.gstNumber.trim().toUpperCase();
    if (!GSTIN_RE.test(gstin)) return setErrors({ ...errors, gstNumber: "Enter a valid 15-character GSTIN first" });
    setFetchingGst(true);
    try {
      const { data } = await axios.get(`${API_URL}/gst/fetch/${gstin}`, authHeaders());
      if (!data?.gstin) return toast.error("GSTIN not found");
      const a = data.pradr?.addr || {};
      setForm((prev) => ({
        ...prev,
        gstNumber: gstin,
        name: data.lgnm || prev.name,
        address: {
          line1: a.bnm || a.st || prev.address.line1,
          city: a.dst || prev.address.city,
          state: a.stcd || prev.address.state,
          pincode: a.pncd || prev.address.pincode,
        },
      }));
      toast.success("Details filled from GST records");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not fetch GST details");
    } finally {
      setFetchingGst(false);
    }
  };

  const save = async () => {
    if (!validate()) return;
    setBusy(true);
    const payload = { ...form, name: form.name.trim(), gstNumber: form.gstNumber.trim().toUpperCase() };
    try {
      if (editingId === "new") {
        await axios.post(`${API_URL}/customer/create`, payload, authHeaders());
        toast.success("Customer added");
      } else {
        await axios.put(`${API_URL}/customer/update/${editingId}`, payload, authHeaders());
        toast.success("Customer updated");
      }
      setEditingId(null);
      await loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save the customer");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/customer/delete/${deleting._id}`, authHeaders());
      toast.success("Customer deleted");
      setDeleting(null);
      await loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting customer");
    } finally {
      setBusy(false);
    }
  };

  const err = (k) => errors[k] && <small className="ac-error">{errors[k]}</small>;

  return (
    <div className="parties-container">
      <div className="ac-page-head">
        <div>
          <h1>Parties</h1>
          <p>Your customers, with what you've billed them and what they still owe.</p>
        </div>
        <div className="ac-actions">
          {canPickContacts && (
            <button className="ac-btn ac-btn-ghost" onClick={pickContacts} disabled={pickingContacts}>
              <i className="fa-solid fa-address-book" /> {pickingContacts ? "Adding…" : "From contacts"}
            </button>
          )}
          <button className="ac-btn ac-btn-ghost" onClick={() => setImporting(true)}><i className="fa-solid fa-file-import" /> Import CSV</button>
          <button className="ac-btn ac-btn-primary" data-guide="add-customer" onClick={openNew}><i className="fa-solid fa-user-plus" /> Add customer</button>
        </div>
      </div>

      <div className="cu-stats">
        <div className="ac-card"><span>Customers</span><b>{UserCustomerData.length}</b></div>
        <div className="ac-card"><span>Total to collect</span><b className="warn">{formatINRWhole(totalOutstanding)}</b></div>
      </div>

      <div className="ac-card cu-panel">
        <div className="ac-search">
          <i className="fa-solid fa-magnifying-glass" />
          <input className="ac-input" placeholder="Search by name, phone, email or GSTIN" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="ac-table-wrap">
          <table className="ac-table stack">
            <thead>
              <tr><th>Customer</th><th>Contact</th><th>GSTIN</th><th className="num">Billed</th><th className="num">To collect</th><th /></tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr><td colSpan="6">
                  <div className="ac-empty">
                    <i className="fa-solid fa-users" />
                    <strong>{UserCustomerData.length ? "No customers match your search" : "No customers yet"}</strong>
                    <p>{UserCustomerData.length ? "Try a different keyword." : "Add your first customer to start invoicing."}</p>
                  </div>
                </td></tr>
              ) : shown.map((c) => {
                const r = rowFor(c);
                return (
                  <tr key={c._id}>
                    <td data-label="Customer" className="strong">
                      <div className="cu-name">
                        <span className="ac-avatar cu-av">{(c.name || "?").charAt(0).toUpperCase()}</span>
                        <div>{c.name}{c.address?.city && <span className="sub">{c.address.city}{c.address.state ? `, ${c.address.state}` : ""}</span>}</div>
                      </div>
                    </td>
                    <td data-label="Contact">{c.phone || "—"}{c.email && <span className="sub">{c.email}</span>}</td>
                    <td data-label="GSTIN">{c.gstNumber || "—"}</td>
                    <td data-label="Billed" className="num">{formatINR(r.billed)}{r.count > 0 && <span className="sub">{r.count} invoice{r.count === 1 ? "" : "s"}</span>}</td>
                    <td data-label="To collect" className="num strong">{r.balance > 0 ? <span className="warn">{formatINR(r.balance)}</span> : <span className="ac-badge ac-badge-green">Settled</span>}</td>
                    <td className="act">
                      <div className="ac-row-actions">
                        <button className="ac-icon-btn" title="Ledger (account statement)" onClick={() => navigate(`/503/ledger/${c._id}`)}><i className="fa-solid fa-book" /></button>
                        <button className="ac-icon-btn" title="Create invoice" onClick={() => navigate("/503/invoice/create")}><i className="fa-solid fa-file-invoice" /></button>
                        <button className="ac-icon-btn" title="Edit" onClick={() => openEdit(c)}><i className="fa-solid fa-pen" /></button>
                        <button className="ac-icon-btn danger" title="Delete" onClick={() => setDeleting(c)}><i className="fa-solid fa-trash" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* add / edit */}
      <Modal
        open={editingId !== null}
        onClose={() => !busy && setEditingId(null)}
        title={editingId === "new" ? "Add customer" : "Edit customer"}
        width={700}
        footer={
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setEditingId(null)} disabled={busy}>Cancel</button>
            <button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save customer"}</button>
          </>
        }
      >
        <h4 className="cu-sec">Basic details</h4>
        <div className="ac-form-grid">
          <div className="ac-field span-2">
            <label htmlFor="cu-gst">GSTIN</label>
            <div className="cu-gst">
              <input id="cu-gst" name="gstNumber" className="ac-input" value={form.gstNumber} onChange={setTop} placeholder="15-character GSTIN" maxLength={15} style={{ textTransform: "uppercase" }} />
              <button type="button" className="ac-btn ac-btn-ghost" onClick={fetchGST} disabled={fetchingGst}>{fetchingGst ? "Fetching…" : "Fetch details"}</button>
            </div>
            {err("gstNumber")}
          </div>
          <div className="ac-field span-2">
            <label htmlFor="cu-name">Name *</label>
            <input id="cu-name" name="name" className="ac-input" value={form.name} onChange={setTop} placeholder="Customer or business name" autoFocus />
            {err("name")}
          </div>
          <div className="ac-field">
            <label htmlFor="cu-phone">Mobile</label>
            <input id="cu-phone" name="phone" className="ac-input" value={form.phone} onChange={setTop} placeholder="10-digit mobile" inputMode="numeric" maxLength={10} />
            {err("phone")}
          </div>
          <div className="ac-field">
            <label htmlFor="cu-email">Email</label>
            <input id="cu-email" name="email" type="email" className="ac-input" value={form.email} onChange={setTop} placeholder="name@company.com" />
            {err("email")}
          </div>
        </div>

        <h4 className="cu-sec">Address</h4>
        <div className="ac-form-grid">
          <div className="ac-field span-2">
            <label htmlFor="cu-line1">Address line</label>
            <input id="cu-line1" name="line1" className="ac-input" value={form.address.line1} onChange={setNested("address")} />
          </div>
          <div className="ac-field"><label htmlFor="cu-city">City</label><input id="cu-city" name="city" className="ac-input" value={form.address.city} onChange={setNested("address")} /></div>
          <div className="ac-field"><label htmlFor="cu-state">State</label><input id="cu-state" name="state" className="ac-input" value={form.address.state} onChange={setNested("address")} /></div>
          <div className="ac-field">
            <label htmlFor="cu-pin">Pincode</label>
            <input id="cu-pin" name="pincode" className="ac-input" value={form.address.pincode} onChange={setNested("address")} inputMode="numeric" maxLength={6} />
            {err("pincode")}
          </div>
        </div>

        <h4 className="cu-sec">Bank details <em>(optional)</em></h4>
        <div className="ac-form-grid">
          <div className="ac-field"><label htmlFor="cu-bank">Bank name</label><input id="cu-bank" name="bankName" className="ac-input" value={form.bankDetails.bankName} onChange={setNested("bankDetails")} /></div>
          <div className="ac-field"><label htmlFor="cu-acc">Account number</label><input id="cu-acc" name="accountNumber" className="ac-input" value={form.bankDetails.accountNumber} onChange={setNested("bankDetails")} inputMode="numeric" /></div>
          <div className="ac-field"><label htmlFor="cu-ifsc">IFSC</label><input id="cu-ifsc" name="ifscCode" className="ac-input" value={form.bankDetails.ifscCode} onChange={setNested("bankDetails")} style={{ textTransform: "uppercase" }} /></div>
        </div>

        <div className="ac-field">
          <label htmlFor="cu-notes">Notes</label>
          <textarea id="cu-notes" name="notes" className="ac-textarea" rows={3} maxLength={500} value={form.notes} onChange={setTop} />
        </div>
      </Modal>

      <ImportCSV
        open={importing}
        onClose={() => setImporting(false)}
        title="Import customers"
        columns={[
          { key: "name", label: "Name", required: true, aliases: ["customer", "party", "company"] },
          { key: "phone", label: "Phone", aliases: ["mobile", "contact"] },
          { key: "email", label: "Email" },
          { key: "gstin", label: "GSTIN", aliases: ["gst", "gstnumber"] },
          { key: "address", label: "Address", aliases: ["line1", "street"] },
          { key: "city", label: "City" },
          { key: "state", label: "State" },
          { key: "pincode", label: "Pincode", aliases: ["pin", "zip"] },
        ]}
        sample={[["Beta Industries Ltd", "9123456780", "accounts@beta.in", "27ABCDE9999F1Z2", "Plot 5 Andheri East", "Mumbai", "Maharashtra", "400069"]]}
        validate={(r) => {
          if (!r.name) return "Name is missing";
          if (r.gstin && !GSTIN_RE.test(r.gstin.toUpperCase())) return "Invalid GSTIN";
          if (r.phone && !/^[6-9]\d{9}$/.test(r.phone.replace(/\D/g, "").slice(-10))) return "Invalid phone";
          if (r.pincode && !/^\d{6}$/.test(r.pincode)) return "Pincode must be 6 digits";
          return "";
        }}
        send={(r) => axios.post(`${API_URL}/customer/create`, {
          name: r.name, email: r.email, phone: r.phone.replace(/\D/g, "").slice(-10), gstNumber: r.gstin.toUpperCase(),
          address: { line1: r.address, city: r.city, state: r.state, pincode: r.pincode },
        }, authHeaders())}
        onDone={loadAllData}
      />

      {/* delete */}
      <Modal
        open={!!deleting}
        onClose={() => !busy && setDeleting(null)}
        title="Delete this customer?"
        width={440}
        footer={
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setDeleting(null)} disabled={busy}>Keep customer</button>
            <button className="ac-btn ac-btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button>
          </>
        }
      >
        <p style={{ lineHeight: 1.65, color: "#121212" }}>
          <b>{deleting?.name}</b> will be removed from your parties. Invoices already issued to them keep their details.
        </p>
      </Modal>
    </div>
  );
};

export default Customer;
