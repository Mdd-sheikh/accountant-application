import React, { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorText } from "../api";
import { Empty, ErrorNote, Modal, Skeleton, useLoad, useToast } from "../components/ui";
import { date, num } from "../format";

export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://accountune.netlify.app").replace(/\/$/, "");

const Blog = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/posts").then((r) => r.data.posts), []);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/posts/${del._id}`); toast("Article deleted"); setDel(null); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Blog</h1><p>Write articles here and publish them straight to your website's Blog page.</p></div>
        <Link className="btn btn-primary" to="/blog/new"><i className="fa-solid fa-plus" /> New article</Link>
      </div>
      <div className="card">
        {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={4} h={50} /> : !data?.length ? (
          <Empty icon="fa-pen-nib" text="No articles yet. Write your first one, or start from the ready-made sample." />
        ) : (
          <div className="table-wrap"><table className="stack">
            <thead><tr><th>Article</th><th>Status</th><th>Date</th><th className="num">Views</th><th /></tr></thead>
            <tbody>{data.map((p) => {
              const scheduled = p.status === "published" && new Date(p.publishedAt) > new Date();
              return (
                <tr key={p._id}>
                  <td><Link to={`/blog/${p._id}`} style={{ fontWeight: 700, color: "#121212" }}>{p.title}</Link><span className="sub">/blog/{p.slug} · {p.readMinutes} min read{p.tags?.length ? ` · ${p.tags.join(", ")}` : ""}</span></td>
                  <td data-label="Status">{scheduled ? <span className="badge line">Scheduled</span> : p.status === "published" ? <span className="badge solid">Published</span> : <span className="badge soft">Draft</span>}</td>
                  <td data-label="Date">{date(p.publishedAt || p.updatedAt)}</td>
                  <td data-label="Views" className="num">{num(p.views)}</td>
                  <td><div className="row" style={{ justifyContent: "flex-end" }}>
                    {p.status === "published" && !scheduled && <a className="btn btn-sm" href={`${SITE_URL}/blog/${p.slug}`} target="_blank" rel="noopener noreferrer"><i className="fa-solid fa-up-right-from-square" /> View</a>}
                    <Link className="btn btn-sm" to={`/blog/${p._id}`}>Edit</Link>
                    <button className="btn btn-sm" aria-label={`Delete ${p.title}`} onClick={() => setDel(p)}><i className="fa-solid fa-trash" /></button>
                  </div></td>
                </tr>
              );
            })}</tbody></table></div>
        )}
      </div>
      <Modal open={!!del} onClose={() => !busy && setDel(null)} title="Delete this article?"
        footer={<><button className="btn" onClick={() => setDel(null)}>Keep it</button><button className="btn btn-primary" onClick={remove} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button></>}>
        <p><b>{del?.title}</b> will be removed from the website too. This can't be undone.</p>
      </Modal>
    </>
  );
};

export default Blog;
