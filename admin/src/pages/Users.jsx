import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { errorText } from "../api";
import { Empty, ErrorNote, Modal, Pager, PlanBadge, Skeleton, useDebounced, useLoad, useToast } from "../components/ui";
import PlanModal from "../components/PlanModal";
import { ago, date, dateTime, initials, money2, num } from "../format";

/* ---------------- the detail drawer for one user ---------------- */
export const UserDrawer = ({ id, onClose, onChanged }) => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get(`/users/${id}`).then((r) => r.data), [id]);
  const [planOpen, setPlanOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [reason, setReason] = useState("");

  useEffect(() => { if (data) setForm({ name: data.user.name || "", phone: data.user.phone || "" }); }, [data]);

  const changed = () => { reload(); onChanged?.(); };
  const saveProfile = async () => {
    setBusy(true);
    try { await api.put(`/users/${id}/profile`, form); toast("Profile updated"); setEditOpen(false); changed(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };
  const toggleSuspend = async () => {
    const suspend = !data.user.suspended;
    setBusy(true);
    try { await api.put(`/users/${id}/suspend`, { suspended: suspend, reason }); toast(suspend ? "Account suspended" : "Account reactivated"); setSuspendOpen(false); setReason(""); changed(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  const u = data?.user;
  const planInfo = data && { id, name: u.name, email: u.email, plan: data.plan, cycle: data.subscription?.cycle, planEnd: data.subscription?.active ? data.subscription.end : null };

  return (
    <Modal open drawer onClose={onClose} title={u ? u.name : "User"}>
      {loading && !data ? <Skeleton n={6} h={22} /> : error ? <ErrorNote text={error} onRetry={reload} /> : data && (
        <>
          <div className="row">
            <div className="avatar" style={{ width: 52, height: 52, fontSize: 18 }}>{initials(u.name)}</div>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 17 }}>{u.name}</b>
              <div className="small muted" style={{ overflowWrap: "anywhere" }}>{u.email || "No email"}{u.phone ? ` · ${u.phone}` : ""}</div>
            </div>
            <span className="spacer" />
            {u.suspended ? <span className="badge line"><i className="fa-solid fa-ban" /> Suspended</span> : <PlanBadge plan={data.plan} />}
          </div>

          <div className="row">
            <button className="btn btn-primary" onClick={() => setPlanOpen(true)}><i className="fa-solid fa-crown" /> Change plan</button>
            <button className="btn" onClick={() => setEditOpen(true)}><i className="fa-solid fa-pen" /> Edit</button>
            <button className="btn btn-danger" onClick={() => setSuspendOpen(true)}><i className={`fa-solid ${u.suspended ? "fa-rotate-left" : "fa-ban"}`} /> {u.suspended ? "Reactivate" : "Suspend"}</button>
          </div>

          <div className="card"><div className="kv">
            <div><small>Joined</small><b>{date(u.createdAt)}</b></div>
            <div><small>Last seen</small><b>{ago(u.lastSeenAt)}</b></div>
            <div><small>Plan</small><b>{data.plan}{data.subscription?.active ? ` · ${data.subscription.cycle}` : ""}</b></div>
            <div><small>{data.subscription?.active ? "Renews / ends" : "Last plan ended"}</small><b>{data.subscription?.end ? date(data.subscription.end) : "—"}</b></div>
            <div><small>Sign-in</small><b>{u.googleId ? "Google" : "Email & password"}</b></div>
            <div><small>Company</small><b>{data.company?.compnayName || "Not set up"}</b></div>
          </div></div>

          <div className="card">
            <h3 style={{ marginBottom: 10 }}>How they use Bookwisely</h3>
            <div className="chips">
              {[["Invoices", data.usage.invoices], ["Customers", data.usage.customers], ["Items", data.usage.items], ["Expenses", data.usage.expenses], ["Purchases", data.usage.purchases], ["Team members", data.team.length]].map(([k, v]) => (
                <span key={k} className="badge">{k}: <b>{num(v)}</b></span>
              ))}
            </div>
            {data.company && <p className="small muted" style={{ marginTop: 10 }}>GSTIN {data.company.companyGST || "—"} · {data.company.companyCity || "—"} · UPI {data.company.upiId ? "added" : "not added"} · reminders {data.company.remindersEnabled ? "on" : "off"}</p>}
          </div>

          {data.subscription?.payments?.length > 0 && (
            <div className="card"><h3 style={{ marginBottom: 8 }}>Payments & plan changes</h3>
              <ul className="timeline">
                {data.subscription.payments.map((p, i) => (
                  <li key={i}><div><b>{p.source === "admin" ? "Plan set by admin" : money2(p.amount)}</b> · {p.plan} {p.cycle}<small>{dateTime(p.paidAt)}{p.note ? ` · ${p.note}` : ""}</small></div></li>
                ))}
              </ul>
            </div>
          )}

          {data.invoices.length > 0 && (
            <div className="card"><h3 style={{ marginBottom: 8 }}>Latest invoices</h3>
              <ul className="timeline">
                {data.invoices.map((i) => <li key={i._id}><div><b>{i.invoiceNumber}</b> · {money2(i.totalAmount)}<small>{i.customer?.name || "—"} · {date(i.date)}</small></div></li>)}
              </ul>
            </div>
          )}

          <div className="card"><h3 style={{ marginBottom: 8 }}>Recent activity</h3>
            {data.activity.length === 0 ? <p className="small muted">Nothing recorded yet.</p> : (
              <ul className="timeline">{data.activity.map((a) => <li key={a._id}><div><b>{a.action}</b>{a.detail ? ` · ${a.detail}` : ""}<small>{a.actorName || "—"} · {ago(a.createdAt)}</small></div></li>)}</ul>
            )}
          </div>

          <PlanModal open={planOpen} onClose={() => setPlanOpen(false)} user={planInfo} onDone={changed} />

          <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile"
            footer={<><button className="btn" onClick={() => setEditOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveProfile} disabled={busy}>{busy ? "Saving…" : "Save"}</button></>}>
            <div className="field"><label htmlFor="eu-name">Name</label><input id="eu-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="eu-phone">Mobile</label><input id="eu-phone" className="input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <p className="small muted">Email can't be changed here because it's the person's login.</p>
          </Modal>

          <Modal open={suspendOpen} onClose={() => setSuspendOpen(false)} title={u.suspended ? "Reactivate this account?" : "Suspend this account?"}
            footer={<><button className="btn" onClick={() => setSuspendOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={toggleSuspend} disabled={busy}>{busy ? "Working…" : u.suspended ? "Reactivate" : "Suspend"}</button></>}>
            <p>{u.suspended ? "They'll be able to sign in and use the app again." : "They (and their team) will be signed out of every request and see a \"suspended\" message. Their data stays safe."}</p>
            {!u.suspended && <div className="field"><label htmlFor="su-r">Reason (for the audit log)</label><input id="su-r" className="input" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Abuse reported, chargeback" /></div>}
          </Modal>
        </>
      )}
    </Modal>
  );
};

/* ---------------- the users list ---------------- */
const Users = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [plan, setPlan] = useState("");
  const [status, setStatus] = useState(params.get("status") || "");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const open = params.get("id");

  useEffect(() => { setPage(1); }, [q, plan, status, sort]);
  const { data, loading, error, reload } = useLoad(
    () => api.get("/users", { params: { search: q, plan, status, sort, page } }).then((r) => r.data), [q, plan, status, sort, page]);

  return (
    <>
      <div className="page-head"><div><h1>Users</h1><p>Everyone who has signed up. Open a person to see how they use the app and to change their plan.</p></div></div>

      <div className="card">
        <div className="filters">
          <input className="input" placeholder="Search name, email or mobile" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
          <select className="select" value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plan"><option value="">All plans</option><option value="free">Free</option><option value="standard">Standard</option><option value="premium">Premium</option></select>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">Any status</option><option value="active">Active (30 days)</option><option value="inactive">Not seen in 30 days</option><option value="suspended">Suspended</option></select>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="new">Newest first</option><option value="seen">Recently active</option><option value="name">Name A–Z</option></select>
        </div>

        <div style={{ marginTop: 14 }}>
          {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={6} h={46} /> : !data?.users.length ? <Empty icon="fa-user-slash" text="No users match these filters." /> : (
            <div className="table-wrap">
              <table className="stack">
                <thead><tr><th>User</th><th>Plan</th><th>Joined</th><th>Last seen</th><th className="num">Invoices</th><th /></tr></thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id} className="click" onClick={() => setParams({ id: u.id })}>
                      <td><div className="user-cell"><div className="avatar">{initials(u.name)}</div><div><b>{u.name}</b><small>{u.email || u.phone || "—"}</small></div></div></td>
                      <td data-label="Plan"><PlanBadge plan={u.plan} />{u.planEnd && <span className="sub">till {date(u.planEnd)}</span>}</td>
                      <td data-label="Joined">{date(u.createdAt)}</td>
                      <td data-label="Last seen">{ago(u.lastSeenAt)}</td>
                      <td data-label="Invoices" className="num">{num(u.invoices)}{u.lastInvoiceAt && <span className="sub">last {ago(u.lastInvoiceAt)}</span>}</td>
                      <td>{u.suspended ? <span className="badge line">Suspended</span> : <i className="fa-solid fa-chevron-right muted" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="users" />}
        </div>
      </div>

      {open && <UserDrawer id={open} onClose={() => setParams({})} onChanged={reload} />}
    </>
  );
};

export default Users;
