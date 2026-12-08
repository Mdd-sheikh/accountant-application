import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Personal_account.css";
import "./signature-fonts.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import useRole from "../../utils/useRole";
import { apiError, authHeaders, formatDate } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";
import { IDLE_OPTIONS, IDLE_WARN_SECONDS, getIdleMinutes, setIdleMinutes, idleLabel } from "../../utils/idleSettings";
import SubscriptionPanel from "../billing/SubscriptionPanel";
import DigestTab from "./DigestTab";
import AccountantTab from "./AccountantTab";
import FeatureGate, { Lock } from "../components/FeatureGate";
import { removeSignatureBackground } from "../../utils/signatureImage";

const SIGN_FONTS = ["Clicker Script", "Bree Serif", "Jost", "Quicksand"];
const ROLE_INFO = {
  owner: "Full control, including billing and the team.",
  admin: "Everything except changing the owner. Can manage the team.",
  staff: "Can create and edit records, but not delete anything.",
  viewer: "Can look at everything but cannot change anything.",
};

// draw a typed signature on a canvas so it can be uploaded as a real image
const renderSignature = async (text, font) => {
  const size = 90;
  try { await document.fonts.load(`${size}px "${font}"`); } catch { /* fall back to the default font */ }
  const canvas = document.createElement("canvas");
  canvas.width = 720; canvas.height = 220;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111936";
  ctx.font = `${size}px "${font}", cursive`;
  ctx.textBaseline = "middle";
  let px = size;
  while (ctx.measureText(text).width > 680 && px > 28) { px -= 4; ctx.font = `${px}px "${font}", cursive`; }
  ctx.fillText(text, 20, 110);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
};

const TABS = [
  { key: "profile", label: "Profile", icon: "fa-user" },
  { key: "subscription", label: "Subscription", icon: "fa-crown" },
  { key: "digest", label: "Daily summary", icon: "fa-sun", gate: "digest" },
  { key: "signature", label: "Signatures", icon: "fa-signature" },
  { key: "team", label: "Team", icon: "fa-users", managerOnly: true, gate: "team" },
  { key: "accountant", label: "Accountant", icon: "fa-user-tie", ownerOnly: true, gate: "accountant" },
  { key: "activity", label: "Activity", icon: "fa-clock-rotate-left", managerOnly: true, gate: "activity" },
  { key: "security", label: "Security", icon: "fa-shield-halved" },
];

const Personal_account = () => {
  const { API_URL, userinformation, setUserinformation, GetSignature, companyList, loadAllData } = useContext(Context);
  const { role, isManager, canWrite } = useRole();
  const [tab, setTab] = useState("profile");

  const visibleTabs = TABS.filter((t) => (!t.managerOnly || isManager) && (!t.ownerOnly || role === "owner"));

  return (
    <div className="profile-page st">
      <div className="ac-page-head">
        <div>
          <h1>Settings</h1>
          <p>Your profile, signatures, team and security.</p>
        </div>
      </div>

      <div className="st-layout">
        <nav className="st-nav" aria-label="Settings sections">
          {visibleTabs.map((t) => (
            <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
              <i className={`fa-solid ${t.icon}`} /> <span>{t.label}</span>{t.gate && <Lock feature={t.gate} />}
            </button>
          ))}
          <Link to="/503/company"><i className="fa-solid fa-building" /> <span>Company profile</span></Link>
        </nav>

        <div className="st-body">
          {tab === "profile" && <ProfileTab API_URL={API_URL} user={userinformation} setUser={setUserinformation} role={role} company={companyList?.[0]} canWrite={canWrite} onSubscription={() => setTab("subscription")} />}
          {tab === "subscription" && <SubscriptionPanel />}
          {tab === "digest" && <FeatureGate feature="digest" icon="fa-sun"><DigestTab API_URL={API_URL} isOwner={role === "owner"} /></FeatureGate>}
          {tab === "signature" && <SignatureTab API_URL={API_URL} list={GetSignature} reload={loadAllData} canWrite={canWrite} />}
          {tab === "accountant" && role === "owner" && <FeatureGate feature="accountant" icon="fa-user-tie"><AccountantTab API_URL={API_URL} /></FeatureGate>}
          {tab === "team" && isManager && <FeatureGate feature="team" icon="fa-users"><TeamTab API_URL={API_URL} myRole={role} /></FeatureGate>}
          {tab === "activity" && isManager && <FeatureGate feature="activity" icon="fa-clock-rotate-left"><ActivityTab API_URL={API_URL} /></FeatureGate>}
          {tab === "security" && <SecurityTab API_URL={API_URL} />}
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- profile */
const ProfileTab = ({ API_URL, user, setUser, role, company, onSubscription }) => {
  const { planInfo } = useContext(Context);
  const [name, setName] = useState(user?.name || "");
  const [busy, setBusy] = useState(false);
  useEffect(() => setName(user?.name || ""), [user?.name]);
  const picRef = useRef(null);
  const [picBusy, setPicBusy] = useState(false);

  const pickPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return toast.error("Use a PNG, JPG or WEBP image");
    if (f.size > 2 * 1024 * 1024) return toast.error("Image must be under 2 MB");
    setPicBusy(true);
    try {
      const body = new FormData();
      body.append("avatar", f);
      const { data } = await axios.put(`${API_URL}/user/avatar`, body, authHeaders());
      setUser({ ...user, avatar: data.data.avatar });
      toast.success("Profile picture updated");
    } catch (err) { toast.error(apiError(err, "Could not upload the picture")); } finally { setPicBusy(false); }
  };

  const removePhoto = async () => {
    setPicBusy(true);
    try {
      await axios.delete(`${API_URL}/user/avatar`, authHeaders());
      setUser({ ...user, avatar: "" });
      toast.success("Profile picture removed");
    } catch (err) { toast.error(apiError(err)); } finally { setPicBusy(false); }
  };

  const [editing, setEditing] = useState(false);
  const canSave = !busy && name.trim().length > 0 && name.trim() !== user?.name;
  const cancel = () => { setName(user?.name || ""); setEditing(false); };

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await axios.put(`${API_URL}/user/profile`, { name: name.trim() }, authHeaders());
      setUser({ ...user, name: data.data.name });
      toast.success("Profile updated");
      setEditing(false);
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <section className="ac-card st-card">
      <div className="st-profile-head">
        <div className="st-avatar-wrap">
          <span className="ac-avatar st-avatar">
            {user?.avatar ? <img src={user.avatar} alt="" /> : (user?.name || "?").charAt(0).toUpperCase()}
          </span>
          <input ref={picRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickPhoto} />
          <div className="st-avatar-actions">
            <button type="button" className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => picRef.current?.click()} disabled={picBusy}>
              <i className="fa-solid fa-camera" /> {picBusy ? "Uploading…" : user?.avatar ? "Change photo" : "Upload photo"}
            </button>
            {user?.avatar && !picBusy && <button type="button" className="st-link-btn" onClick={removePhoto}>Remove</button>}
          </div>
        </div>
        <div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>
          <span className="ac-badge ac-badge-blue">{role}</span>
          {user?.workspace && <span className="st-ws"> · works in {user.workspace}'s books</span>}
        </div>
      </div>
      <p className="st-roleinfo">{ROLE_INFO[role]}</p>

      {planInfo && (
        <button type="button" className="st-sub-line" onClick={onSubscription}>
          <span className="st-sub-ico"><i className="fa-solid fa-crown" /></span>
          <span>
            <b>{planInfo.planName} plan</b>
            <small>
              {planInfo.active
                ? `Started ${formatDate(planInfo.periodStart)} · expires ${formatDate(planInfo.periodEnd)} (${planInfo.daysLeft} day${planInfo.daysLeft === 1 ? "" : "s"} left)`
                : planInfo.expired ? `Expired on ${formatDate(planInfo.endedOn)} — renew to continue` : "No expiry · upgrade any time"}
            </small>
          </span>
          <i className="fa-solid fa-chevron-right" />
        </button>
      )}

      <div className="st-details-head">
        <h3>Profile details</h3>
        {!editing && <button type="button" className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => setEditing(true)}><i className="fa-solid fa-pen" /> Edit profile</button>}
      </div>

      {editing ? (
        <>
          <div className="ac-form-grid">
            <div className="ac-field span-2">
              <label htmlFor="st-name">Your name</label>
              <input id="st-name" className="ac-input" value={name} maxLength={80} autoFocus
                onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && canSave) save(); if (e.key === "Escape") cancel(); }} />
            </div>
            <div className="ac-field"><label htmlFor="st-email">Email</label><input id="st-email" className="ac-input" value={user?.email || ""} readOnly /><small className="de-hint">Email is your login and can't be changed here.</small></div>
          </div>
          <div className="st-actions st-actions-split">
            <button type="button" className="ac-btn ac-btn-ghost" onClick={cancel} disabled={busy}>Cancel</button>
            <button type="button" className="ac-btn ac-btn-primary" onClick={save} disabled={!canSave}>{busy ? "Saving…" : "Save changes"}</button>
          </div>
        </>
      ) : (
        <dl className="st-details">
          <div><dt><i className="fa-regular fa-user" /> Name</dt><dd>{user?.name || "—"}</dd></div>
          <div><dt><i className="fa-regular fa-envelope" /> Email</dt><dd>{user?.email || "—"}</dd></div>
          <div><dt><i className="fa-regular fa-calendar" /> Member since</dt><dd>{user?.createdAt ? formatDate(user.createdAt) : "—"}</dd></div>
          <div><dt><i className="fa-regular fa-building" /> Company</dt><dd>{company?.compnayName || "Not set up yet"}</dd></div>
        </dl>
      )}
    </section>
  );
};

/* ------------------------------------------------------------- signatures */
const SignatureTab = ({ API_URL, list, reload, canWrite }) => {
  const [mode, setMode] = useState("type");
  const [text, setText] = useState("");
  const [font, setFont] = useState(SIGN_FONTS[0]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [clean, setClean] = useState(true);         // remove the paper background and crop
  const [cleaned, setCleaned] = useState(null);     // processed PNG blob
  const [processing, setProcessing] = useState(false);
  const fileRef = useRef(null);

  // clean the picked photo whenever the file or the switch changes
  useEffect(() => {
    setCleaned(null);
    if (!file) { setPreview(""); return undefined; }
    if (!clean) { const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }
    let alive = true;
    setProcessing(true);
    removeSignatureBackground(file)
      .then((blob) => { if (alive) { setCleaned(blob); setPreview(URL.createObjectURL(blob)); } })
      .catch((err) => { if (alive) { toast.error(err.message); setClean(false); } })
      .finally(() => { if (alive) setProcessing(false); });
    return () => { alive = false; };
  }, [file, clean]);

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return toast.error("Use a PNG, JPG or WEBP image");
    if (f.size > 8 * 1024 * 1024) return toast.error("Image must be under 8 MB");
    setClean(true); setFile(f);
  };

  const add = async () => {
    if (mode === "type" && !text.trim()) return toast.error("Type your name to create a signature");
    if (mode === "upload" && !file) return toast.error("Choose an image first");
    if (mode === "upload" && clean && !cleaned) return toast.error("Hold on, the image is still being cleaned");
    setBusy(true);
    try {
      const body = new FormData();
      const blob = mode === "type" ? await renderSignature(text.trim(), font) : clean ? cleaned : file;
      if (blob.size > 2 * 1024 * 1024) { setBusy(false); return toast.error("Image must be under 2 MB"); }
      body.append("signatureImage", blob, mode === "type" || clean ? "signature.png" : file.name);
      body.append("signatureName", label.trim() || (mode === "type" ? text.trim() : "Signature"));
      body.append("font", mode === "type" ? font : "");
      await axios.post(`${API_URL}/customer/signature`, body, authHeaders());
      toast.success("Signature saved");
      setText(""); setFile(null); setPreview(""); setLabel("");
      await reload();
    } catch (err) { toast.error(apiError(err, "Could not save the signature")); } finally { setBusy(false); }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/customer/signature/delete/${deleting._id}`, authHeaders());
      toast.success("Signature deleted"); setDeleting(null); await reload();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <section className="ac-card st-card">
        <h2>Your signatures</h2>
        <p className="st-sub">The one you pick when creating an invoice is printed above "Authorized Signatory".</p>
        {list.length === 0 ? (
          <div className="ac-empty" style={{ padding: "24px 0" }}><i className="fa-solid fa-signature" /><strong>No signatures yet</strong><p>Add one below.</p></div>
        ) : (
          <div className="st-sigs">
            {list.map((s) => (
              <figure key={s._id}>
                {s.signatureImage ? <img src={s.signatureImage} alt={s.signatureName || "Signature"} /> : <span className="st-noimg">No image</span>}
                <figcaption>{s.signatureName || "Signature"}</figcaption>
                {canWrite && <button className="ac-icon-btn danger" title="Delete" onClick={() => setDeleting(s)}><i className="fa-solid fa-trash" /></button>}
              </figure>
            ))}
          </div>
        )}
      </section>

      {canWrite && (
        <section className="ac-card st-card">
          <h2>Add a signature</h2>
          <div className="ac-tabs" style={{ margin: "12px 0 16px" }}>
            <button className={`ac-tab ${mode === "type" ? "active" : ""}`} onClick={() => setMode("type")}>Type it</button>
            <button className={`ac-tab ${mode === "upload" ? "active" : ""}`} onClick={() => setMode("upload")}>Upload image</button>
          </div>

          {mode === "type" ? (
            <>
              <div className="ac-form-grid">
                <div className="ac-field"><label htmlFor="sg-text">Your name</label><input id="sg-text" className="ac-input" value={text} maxLength={40} onChange={(e) => setText(e.target.value)} placeholder="e.g. Anil Shah" /></div>
                <div className="ac-field"><label htmlFor="sg-font">Style</label><select id="sg-font" className="ac-select" value={font} onChange={(e) => setFont(e.target.value)}>{SIGN_FONTS.map((f) => <option key={f}>{f}</option>)}</select></div>
              </div>
              <div className="st-sig-preview" style={{ fontFamily: `"${font}", cursive` }}>{text || "Your signature"}</div>
            </>
          ) : (
            <div className="st-upload">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
              <button className="ac-btn ac-btn-ghost" onClick={() => fileRef.current?.click()}><i className="fa-solid fa-upload" /> Choose image</button>
              {file && (
                <label className="st-clean">
                  <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} />
                  <span><b>Remove background &amp; crop</b><small>Turns a photo of your signature on paper into a clean, transparent signature.</small></span>
                </label>
              )}
              {processing && <small className="st-processing"><i className="fa-solid fa-wand-magic-sparkles" /> Removing the background…</small>}
              {preview && !processing && <img className={clean ? "st-checker" : ""} src={preview} alt="Signature preview" />}
              <small>Sign on white paper with a dark pen and take the photo in good light · PNG, JPG or WEBP</small>
            </div>
          )}

          <div className="ac-field" style={{ marginTop: 14 }}><label htmlFor="sg-label">Label (optional)</label><input id="sg-label" className="ac-input" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Director" /></div>
          <div className="st-actions"><button className="ac-btn ac-btn-primary" onClick={add} disabled={busy || processing}>{busy ? "Saving…" : "Save signature"}</button></div>
        </section>
      )}

      <Modal open={!!deleting} onClose={() => !busy && setDeleting(null)} title="Delete this signature?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setDeleting(null)}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button></>}>
        <p className="inv-hint">Invoices you already issued keep their copy of this signature.</p>
      </Modal>
    </>
  );
};

/* ------------------------------------------------------------------- team */
const TeamTab = ({ API_URL, myRole }) => {
  const [members, setMembers] = useState([]);
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);       // null | { id?, name, email, password, role }
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/team/list`, authHeaders());
      setMembers(data.members); setOwner(data.owner);
    } catch (err) { setError(apiError(err, "Could not load your team")); } finally { setLoading(false); }
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!form.id && (!form.name.trim() || !form.email.trim())) return toast.error("Enter a name and email");
    if (form.password && form.password.length < 10) return toast.error("The password must be at least 10 characters");
    if (!form.id && !form.password) return toast.error("Set a password of at least 10 characters");
    setBusy(true);
    try {
      if (form.id) await axios.put(`${API_URL}/team/update/${form.id}`, { role: form.role, name: form.name, password: form.password || undefined }, authHeaders());
      else await axios.post(`${API_URL}/team/add`, form, authHeaders());
      toast.success(form.id ? "Team member updated" : "Team member added");
      setForm(null); load();
    } catch (err) { if (!isPlanError(err)) toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const toggleActive = async (m) => {
    try { await axios.put(`${API_URL}/team/update/${m.id}`, { active: !m.active }, authHeaders()); load(); }
    catch (err) { toast.error(apiError(err)); }
  };

  const confirmRemove = async () => {
    setBusy(true);
    try { await axios.delete(`${API_URL}/team/remove/${removing.id}`, authHeaders()); toast.success("Team member removed"); setRemoving(null); load(); }
    catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const roles = myRole === "owner" ? ["admin", "staff", "viewer"] : ["staff", "viewer"];

  return (
    <section className="ac-card st-card">
      <div className="st-head">
        <div><h2>Team</h2><p className="st-sub">Give accountants and staff their own login to this business's books.</p></div>
        <button className="ac-btn ac-btn-primary" onClick={() => setForm({ name: "", email: "", password: "", role: "staff" })}><i className="fa-solid fa-user-plus" /> Add member</button>
      </div>

      <ul className="st-roles">
        {["admin", "staff", "viewer"].map((r) => <li key={r}><b>{r}</b> — {ROLE_INFO[r]}</li>)}
      </ul>

      {loading ? <div className="ac-skel" style={{ height: 120 }} /> : error ? (
        <div className="ac-empty"><i className="fa-solid fa-triangle-exclamation" /><strong>{error}</strong><button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={load}>Try again</button></div>
      ) : (
        <div className="st-members">
          {owner && (
            <div className="st-member">
              <span className="ac-avatar">{owner.name.charAt(0).toUpperCase()}</span>
              <div><b>{owner.name}</b><small>{owner.email}</small></div>
              <span className="ac-badge ac-badge-violet" style={{ background: "rgba(72,94,176,0.05)", color: "#485EB0" }}>owner</span>
            </div>
          )}
          {members.length === 0 && <p className="st-sub" style={{ padding: "8px 0" }}>No team members yet.</p>}
          {members.map((m) => (
            <div className={`st-member ${m.active ? "" : "off"}`} key={m.id}>
              <span className="ac-avatar">{m.name.charAt(0).toUpperCase()}</span>
              <div><b>{m.name}</b><small>{m.email}</small></div>
              <span className={`ac-badge ${m.role === "admin" ? "ac-badge-blue" : m.role === "staff" ? "ac-badge-green" : "ac-badge-grey"}`}>{m.role}</span>
              <div className="st-member-actions">
                {(myRole === "owner" || m.role !== "admin") && (
                  <>
                    <button className="ac-icon-btn" title="Edit" onClick={() => setForm({ id: m.id, name: m.name, email: m.email, password: "", role: m.role })}><i className="fa-solid fa-pen" /></button>
                    <button className="ac-icon-btn" title={m.active ? "Switch access off" : "Switch access on"} onClick={() => toggleActive(m)}><i className={`fa-solid ${m.active ? "fa-toggle-on" : "fa-toggle-off"}`} /></button>
                    <button className="ac-icon-btn danger" title="Remove" onClick={() => setRemoving(m)}><i className="fa-solid fa-trash" /></button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => !busy && setForm(null)} title={form?.id ? "Edit team member" : "Add team member"}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setForm(null)} disabled={busy}>Cancel</button><button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button></>}>
        {form && (
          <div className="ac-form-grid">
            <div className="ac-field span-2"><label htmlFor="tm-name">Name</label><input id="tm-name" className="ac-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></div>
            <div className="ac-field span-2"><label htmlFor="tm-email">Email (their login)</label><input id="tm-email" type="email" className="ac-input" value={form.email} readOnly={!!form.id} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="ac-field span-2"><label htmlFor="tm-role">Role</label>
              <select id="tm-role" className="ac-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {roles.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <small className="de-hint">{ROLE_INFO[form.role]}</small>
            </div>
            <div className="ac-field span-2"><label htmlFor="tm-pass">{form.id ? "New password (leave empty to keep)" : "Password (min. 10 characters)"}</label>
              <input id="tm-pass" type="password" className="ac-input" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <small className="de-hint">Share it with them privately — they can change it under Security.</small></div>
          </div>
        )}
      </Modal>

      <Modal open={!!removing} onClose={() => !busy && setRemoving(null)} title="Remove this team member?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setRemoving(null)}>Keep</button><button className="ac-btn ac-btn-danger" onClick={confirmRemove} disabled={busy}>{busy ? "Removing…" : "Remove"}</button></>}>
        <p className="inv-hint"><b>{removing?.name}</b> will no longer be able to log in. Anything they created stays in your books.</p>
      </Modal>
    </section>
  );
};

/* --------------------------------------------------------------- activity */
const ago = (d) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(d)) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return formatDate(d);
};

const ActivityTab = ({ API_URL }) => {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/activity/list`, { ...authHeaders(), params: { page: p } });
      setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
      setPage(data.page); setPages(data.pages);
    } catch (err) { setError(apiError(err, "Could not load the activity log")); } finally { setLoading(false); }
  }, [API_URL]);
  useEffect(() => { load(1); }, [load]);

  return (
    <section className="ac-card st-card">
      <h2>Activity</h2>
      <p className="st-sub">Everything that was created, changed or cancelled — and by whom. Kept for one year.</p>
      {error ? (
        <div className="ac-empty"><i className="fa-solid fa-triangle-exclamation" /><strong>{error}</strong><button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={() => load(1)}>Try again</button></div>
      ) : items.length === 0 && !loading ? (
        <div className="ac-empty"><i className="fa-solid fa-clock-rotate-left" /><strong>No activity yet</strong><p>Changes you and your team make will show up here.</p></div>
      ) : (
        <ul className="st-activity">
          {items.map((a) => (
            <li key={a._id}>
              <span className="ac-avatar">{(a.actorName || "?").charAt(0).toUpperCase()}</span>
              <div>
                <p><b>{a.actorName}</b> {a.actorRole && a.actorRole !== "owner" && <em>{a.actorRole}</em>} {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{a.detail && <> · <strong>{a.detail}</strong></>}</p>
                <small title={new Date(a.createdAt).toLocaleString("en-IN")}>{ago(a.createdAt)}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
      {loading && <div className="ac-skel" style={{ height: 60, marginTop: 8 }} />}
      {!loading && page < pages && <div className="st-actions" style={{ justifyContent: "center" }}><button className="ac-btn ac-btn-ghost" onClick={() => load(page + 1)}>Load more</button></div>}
    </section>
  );
};

/* --------------------------------------------------------------- security */
const SecurityTab = ({ API_URL }) => (
  <>
    <PasswordCard API_URL={API_URL} />
    <SessionsCard API_URL={API_URL} />
  </>
);

/** Automatic sign-out when this device is left alone, and signing out every other device. */
const SessionsCard = ({ API_URL }) => {
  const [idle, setIdle] = useState(getIdleMinutes);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = (e) => {
    const n = parseInt(e.target.value, 10);
    setIdle(n);
    setIdleMinutes(n);
    toast.success(n ? `This device will sign out after ${idleLabel(n)} of inactivity.` : "Automatic sign-out is off on this device.");
  };

  const others = async () => {
    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/user/logout-others`, {}, authHeaders());
      if (data.token) localStorage.setItem("token", data.token);            // this device stays signed in with a fresh sign-in
      toast.success(data.message || "All your other devices were signed out.");
      setAsk(false);
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <section className="ac-card st-card">
      <h2>Sessions and privacy</h2>
      <p className="st-sub">Keep your books private if a device is left open, shared or lost.</p>

      <div className="st-row">
        <label htmlFor="st-idle"><b>Sign out automatically when I am away</b></label>
        <select id="st-idle" className="ac-select" style={{ maxWidth: 280 }} value={idle} onChange={pick}>
          {IDLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <small>Applies to this device only. You get a {IDLE_WARN_SECONDS}-second warning first, so nothing is lost by accident.</small>
      </div>

      <div className="st-row">
        <b>Sign out other devices</b>
        <small>Signs you out on every other phone, computer and browser. You stay signed in here. Changing your password does this too.</small>
        {ask ? (
          <div className="st-actions">
            <button className="ac-btn ac-btn-primary" onClick={others} disabled={busy}>{busy ? "Signing out…" : "Yes, sign them out"}</button>
            <button className="ac-btn ac-btn-ghost" onClick={() => setAsk(false)} disabled={busy}>Cancel</button>
          </div>
        ) : (
          <div className="st-actions"><button className="ac-btn ac-btn-ghost" onClick={() => setAsk(true)}><i className="fa-solid fa-right-from-bracket" /> Sign out other devices</button></div>
        )}
      </div>
    </section>
  );
};

const PasswordCard = ({ API_URL }) => {
  const [f, setF] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const strength = (() => {
    const p = f.newPassword;
    let s = 0;
    if (p.length >= 10) s++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return p ? s : 0;
  })();

  const save = async () => {
    if (f.newPassword.length < 10) return toast.error("The new password must be at least 10 characters");
    if (f.newPassword !== f.confirm) return toast.error("The two new passwords do not match");
    setBusy(true);
    try {
      const { data } = await axios.put(`${API_URL}/user/password`, { currentPassword: f.currentPassword, newPassword: f.newPassword }, authHeaders());
      if (data.token) localStorage.setItem("token", data.token);            // other devices are signed out; this one keeps going
      toast.success(data.message || "Password changed");
      setF({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <section className="ac-card st-card">
      <h2>Change password</h2>
      <p className="st-sub">Use at least 10 characters. A mix of letters, numbers and symbols is stronger.</p>
      <div className="ac-form-grid" style={{ maxWidth: 520 }}>
        <div className="ac-field span-2"><label htmlFor="pw-cur">Current password</label><input id="pw-cur" type={show ? "text" : "password"} autoComplete="current-password" className="ac-input" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></div>
        <div className="ac-field span-2">
          <label htmlFor="pw-new">New password</label>
          <input id="pw-new" type={show ? "text" : "password"} autoComplete="new-password" className="ac-input" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
          <div className="st-meter" aria-hidden="true"><i className={`s${strength}`} /></div>
        </div>
        <div className="ac-field span-2"><label htmlFor="pw-conf">Confirm new password</label><input id="pw-conf" type={show ? "text" : "password"} autoComplete="new-password" className="ac-input" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></div>
        <label className="de-check span-2"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
      </div>
      <div className="st-actions"><button className="ac-btn ac-btn-primary" onClick={save} disabled={busy || !f.currentPassword || !f.newPassword}>{busy ? "Saving…" : "Update password"}</button></div>
    </section>
  );
};

export default Personal_account;
