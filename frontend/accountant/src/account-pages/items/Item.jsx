import React, { useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Item.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import ImportCSV from "../components/ImportCSV";
import { authHeaders, formatINR, formatINRWhole } from "../../utils/format";

const GST_SLABS = [0, 0.1, 0.25, 1.5, 3, 5, 6, 7.5, 12, 18, 28];
const UNITS = ["PCS", "KG", "GM", "LTR", "MTR", "BOX", "BAG", "BAL", "SET", "HRS", "NOS", "OTH"];

const EMPTY = { name: "", hsnCode: "", gstRate: "18", unit: "PCS", category: "", price: "", quantity: "", discount: "", barcode: "" };

const Item = () => {
    const { API_URL, items, loadAllData } = useContext(Context);

    const [params] = useSearchParams();
    const [search, setSearch] = useState(params.get("q") || "");
    useEffect(() => { setSearch(params.get("q") || ""); }, [params]);
    const [category, setCategory] = useState("all");
    const [form, setForm] = useState(EMPTY);
    const [editingId, setEditingId] = useState(null);   // null = closed, "new" = add, id = edit
    const [deleting, setDeleting] = useState(null);
    const [busy, setBusy] = useState(false);
    const [importing, setImporting] = useState(false);
    const [errors, setErrors] = useState({});

    const categories = useMemo(
        () => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(),
        [items]
    );

    const shown = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((i) => {
            if (category !== "all" && i.category !== category) return false;
            if (!q) return true;
            return [i.name, i.category, i.hsnCode].some((v) => (v || "").toLowerCase().includes(q));
        });
    }, [items, search, category]);

    const stats = useMemo(() => ({
        total: items.length,
        value: items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0),
        low: items.filter((i) => i.quantity !== undefined && i.quantity !== null && i.quantity !== "" && Number(i.quantity) <= 5).length,
    }), [items]);

    const openNew = () => { setForm(EMPTY); setErrors({}); setEditingId("new"); };
    const openEdit = (item) => {
        setForm({
            name: item.name || "",
            hsnCode: item.hsnCode || "",
            gstRate: item.gstRate !== undefined && item.gstRate !== null ? String(item.gstRate) : "18",
            unit: item.unit || "PCS",
            category: item.category || "",
            price: item.price ?? "",
            quantity: item.quantity ?? "",
            discount: item.discount ?? "",
            barcode: item.barcode || "",
        });
        setErrors({});
        setEditingId(item._id);
    };
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = "Item name is required";
        if (form.price === "" || Number(form.price) < 0) e.price = "Enter a valid price";
        if (form.hsnCode && !/^\d{4,8}$/.test(form.hsnCode.trim())) e.hsnCode = "HSN/SAC must be 4–8 digits";
        if (form.quantity !== "" && Number(form.quantity) < 0) e.quantity = "Cannot be negative";
        if (form.discount !== "" && Number(form.discount) < 0) e.discount = "Cannot be negative";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const save = async () => {
        if (!validate()) return;
        setBusy(true);
        const payload = {
            ...form,
            name: form.name.trim(),
            hsnCode: form.hsnCode.trim(),
            barcode: String(form.barcode || "").trim(),
            gstRate: Number(form.gstRate),
            price: Number(form.price),
            quantity: form.quantity === "" ? undefined : Number(form.quantity),
            discount: form.discount === "" ? undefined : Number(form.discount),
        };
        try {
            if (editingId === "new") {
                await axios.post(`${API_URL}/items/create/item`, payload, authHeaders());
                toast.success("Item added");
            } else {
                await axios.put(`${API_URL}/items/update/item/${editingId}`, payload, authHeaders());
                toast.success("Item updated");
            }
            setEditingId(null);
            await loadAllData();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not save the item");
        } finally {
            setBusy(false);
        }
    };

    const confirmDelete = async () => {
        setBusy(true);
        try {
            await axios.delete(`${API_URL}/items/delete/item/${deleting._id}`, authHeaders());
            toast.success("Item deleted");
            setDeleting(null);
            await loadAllData();
        } catch (err) {
            toast.error(err.response?.data?.message || "Delete failed");
        } finally {
            setBusy(false);
        }
    };

    const field = (name, label, props = {}) => (
        <div className="ac-field">
            <label htmlFor={`item-${name}`}>{label}</label>
            <input id={`item-${name}`} name={name} className="ac-input" value={form[name]} onChange={set} {...props} />
            {errors[name] && <small className="ac-error">{errors[name]}</small>}
        </div>
    );

    return (
        <div className="item-page">
            <div className="ac-page-head">
                <div>
                    <h1>Items</h1>
                    <p>Products and services you can add to invoices in one click.</p>
                </div>
                <div className="ac-actions">
                    <button className="ac-btn ac-btn-ghost" onClick={() => setImporting(true)}><i className="fa-solid fa-file-import" /> Import CSV</button>
                    <button className="ac-btn ac-btn-primary" data-guide="add-item" onClick={openNew}><i className="fa-solid fa-plus" /> Add item</button>
                </div>
            </div>

            <div className="it-stats">
                <div className="ac-card"><span>Total items</span><b>{stats.total}</b></div>
                <div className="ac-card"><span>Stock value</span><b>{formatINRWhole(stats.value)}</b></div>
                <div className="ac-card"><span>Low stock (≤ 5)</span><b className={stats.low ? "warn" : ""}>{stats.low}</b></div>
            </div>

            <div className="ac-card it-panel">
                <div className="it-filters">
                    <div className="ac-search">
                        <i className="fa-solid fa-magnifying-glass" />
                        <input className="ac-input" placeholder="Search by name, category or HSN" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <select className="ac-select it-cat" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                        <option value="all">All categories</option>
                        {categories.map((c) => <option key={c}>{c}</option>)}
                    </select>
                </div>

                <div className="ac-table-wrap">
                    <table className="ac-table stack">
                        <thead>
                            <tr>
                                <th>Item</th><th>HSN / SAC</th><th>Category</th>
                                <th className="num">Price</th><th className="num">GST</th><th className="num">Stock</th><th />
                            </tr>
                        </thead>
                        <tbody>
                            {shown.length === 0 ? (
                                <tr><td colSpan="7">
                                    <div className="ac-empty">
                                        <i className="fa-solid fa-box-open" />
                                        <strong>{items.length ? "No items match your search" : "No items yet"}</strong>
                                        <p>{items.length ? "Try a different keyword." : "Add products or services to speed up invoicing."}</p>
                                    </div>
                                </td></tr>
                            ) : shown.map((item) => {
                                const low = item.quantity !== undefined && item.quantity !== null && item.quantity !== "" && Number(item.quantity) <= 5;
                                return (
                                    <tr key={item._id}>
                                        <td data-label="Item" className="strong">{item.name}<span className="sub">per {item.unit || "unit"}</span></td>
                                        <td data-label="HSN / SAC">{item.hsnCode || "—"}</td>
                                        <td data-label="Category">{item.category ? <span className="ac-badge ac-badge-blue">{item.category}</span> : "—"}</td>
                                        <td data-label="Price" className="num strong">{formatINR(item.price)}</td>
                                        <td data-label="GST" className="num">{item.gstRate ?? 0}%</td>
                                        <td data-label="Stock" className="num">
                                            {item.quantity === undefined || item.quantity === null || item.quantity === "" ? "—" : (
                                                <span className={`ac-badge ${low ? "ac-badge-amber" : "ac-badge-green"}`}>{item.quantity}</span>
                                            )}
                                        </td>
                                        <td className="act">
                                            <div className="ac-row-actions">
                                                <button className="ac-icon-btn" title="Edit" onClick={() => openEdit(item)}><i className="fa-solid fa-pen" /></button>
                                                <button className="ac-icon-btn danger" title="Delete" onClick={() => setDeleting(item)}><i className="fa-solid fa-trash" /></button>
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
                title={editingId === "new" ? "Add item" : "Edit item"}
                width={620}
                footer={
                    <>
                        <button className="ac-btn ac-btn-ghost" onClick={() => setEditingId(null)} disabled={busy}>Cancel</button>
                        <button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : editingId === "new" ? "Add item" : "Save changes"}</button>
                    </>
                }
            >
                <div className="ac-form-grid">
                    <div className="span-2">{field("name", "Item name *", { placeholder: "e.g. Website design", autoFocus: true })}</div>
                    {field("hsnCode", "HSN / SAC code", { placeholder: "e.g. 998314", inputMode: "numeric" })}
                    <div className="ac-field">
                        <label htmlFor="item-gstRate">GST rate</label>
                        <select id="item-gstRate" name="gstRate" className="ac-select" value={form.gstRate} onChange={set}>
                            {GST_SLABS.map((r) => <option key={r} value={r}>{r}%</option>)}
                        </select>
                    </div>
                    {field("price", "Price (₹) *", { type: "number", min: "0", step: "0.01", placeholder: "0.00" })}
                    <div className="ac-field">
                        <label htmlFor="item-unit">Unit</label>
                        <select id="item-unit" name="unit" className="ac-select" value={form.unit} onChange={set}>
                            {UNITS.map((u) => <option key={u}>{u}</option>)}
                        </select>
                    </div>
                    {field("quantity", "Stock quantity", { type: "number", min: "0", placeholder: "Optional" })}
                    {field("discount", "Default discount (₹)", { type: "number", min: "0", placeholder: "Optional" })}
                    <div className="span-2">{field("category", "Category", { placeholder: "e.g. Services", list: "item-categories" })}</div>
                    <div className="span-2">{field("barcode", "Barcode (optional)", { placeholder: "Scan the pack here, or type the number", inputMode: "numeric", maxLength: 64 })}</div>
                    <datalist id="item-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
                </div>
            </Modal>

            <ImportCSV
                open={importing}
                onClose={() => setImporting(false)}
                title="Import items"
                columns={[
                    { key: "name", label: "Name", required: true, aliases: ["item", "product"] },
                    { key: "hsn", label: "HSN", aliases: ["hsncode", "sac", "hsnsac"] },
                    { key: "gst_rate", label: "GST rate", aliases: ["gst", "gstrate", "tax"] },
                    { key: "price", label: "Price", aliases: ["rate", "mrp", "cost"] },
                    { key: "unit", label: "Unit", aliases: ["uom"] },
                    { key: "stock", label: "Stock", aliases: ["quantity", "qty"] },
                    { key: "category", label: "Category" },
                    { key: "discount", label: "Discount" },
                ]}
                sample={[["Office chair", "9401", "18", "6500", "PCS", "10", "Furniture", "0"], ["Website design", "998314", "18", "25000", "HRS", "", "Services", ""]]}
                validate={(r) => {
                    if (!r.name) return "Name is missing";
                    if (r.price === "" || isNaN(Number(r.price)) || Number(r.price) < 0) return "Price must be a number";
                    if (r.gst_rate !== "" && (isNaN(Number(r.gst_rate)) || Number(r.gst_rate) < 0 || Number(r.gst_rate) > 40)) return "GST rate must be 0–40";
                    if (r.hsn && !/^\d{4,8}$/.test(r.hsn)) return "HSN must be 4–8 digits";
                    if (r.stock !== "" && (isNaN(Number(r.stock)) || Number(r.stock) < 0)) return "Stock must be a number";
                    return "";
                }}
                send={(r) => axios.post(`${API_URL}/items/create/item`, {
                    name: r.name, hsnCode: r.hsn, gstRate: r.gst_rate === "" ? 18 : Number(r.gst_rate), price: Number(r.price),
                    unit: (r.unit || "PCS").toUpperCase(), category: r.category,
                    quantity: r.stock === "" ? undefined : Number(r.stock), discount: r.discount === "" ? undefined : Number(r.discount),
                }, authHeaders())}
                onDone={loadAllData}
            />

            {/* delete */}
            <Modal
                open={!!deleting}
                onClose={() => !busy && setDeleting(null)}
                title="Delete this item?"
                width={440}
                footer={
                    <>
                        <button className="ac-btn ac-btn-ghost" onClick={() => setDeleting(null)} disabled={busy}>Keep item</button>
                        <button className="ac-btn ac-btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button>
                    </>
                }
            >
                <p style={{ lineHeight: 1.65, color: "#121212" }}>
                    <b>{deleting?.name}</b> will be removed from your catalogue. Existing invoices that used it are not affected.
                </p>
            </Modal>
        </div>
    );
};

export default Item;
