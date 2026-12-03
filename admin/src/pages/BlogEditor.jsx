import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorText } from "../api";
import { ErrorNote, Modal, Skeleton, useToast } from "../components/ui";
import { readMinutes, renderMarkdown, wordCount } from "../md";
import { SAMPLE } from "../sampleArticle";
import { SITE_URL } from "../config";

const EMPTY = { title: "", slug: "", excerpt: "", content: "", coverImage: "", tags: "", seoTitle: "", seoDescription: "", authorName: "Bookwisely Team", status: "draft", publishedAt: "" };
const toLocal = (d) => { if (!d) return ""; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

const BlogEditor = () => {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const nav = useNavigate();
  const toast = useToast();
  const ta = useRef(null);
  const fileRef = useRef(null);
  const coverRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("write");
  const [busy, setBusy] = useState("");
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [askSample, setAskSample] = useState(false);

  useEffect(() => {
    if (isNew) return undefined;
    api.get(`/posts/${id}`).then((r) => {
      const p = r.data.post;
      setForm({ ...EMPTY, ...p, tags: (p.tags || []).join(", "), publishedAt: toLocal(p.publishedAt) });
      setSlugTouched(true);
    }).catch((err) => setError(errorText(err, "Could not load this article"))).finally(() => setLoading(false));
    return undefined;
  }, [id, isNew]);

  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); };
  const html = useMemo(() => renderMarkdown(form.content), [form.content]);
  const words = wordCount(form.content);

  /* ---- toolbar: wrap or insert text at the cursor ---- */
  const edit = (fn) => {
    const el = ta.current;
    const start = el?.selectionStart ?? form.content.length, end = el?.selectionEnd ?? form.content.length;
    const sel = form.content.slice(start, end);
    const { text, from, to } = fn(sel);
    set({ content: form.content.slice(0, start) + text + form.content.slice(end) });
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + from, start + to); });
  };
  const wrap = (a, b = a, ph = "text") => edit((s) => ({ text: `${a}${s || ph}${b}`, from: a.length, to: a.length + (s || ph).length }));
  const line = (prefix, ph = "Heading") => edit((s) => ({ text: `${prefix}${s || ph}`, from: prefix.length, to: prefix.length + (s || ph).length }));
  const link = () => edit((s) => ({ text: `[${s || "link text"}](https://)`, from: s ? s.length + 3 : 12, to: s ? s.length + 11 : 20 }));

  const upload = async (file) => {
    if (!file) return null;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { toast("Use a PNG, JPG or WEBP image", "err"); return null; }
    if (file.size > 4 * 1024 * 1024) { toast("Image must be under 4 MB", "err"); return null; }
    setBusy("upload");
    try {
      const body = new FormData(); body.append("image", file);
      const { data } = await api.post("/upload", body);
      return data.url;
    } catch (err) { toast(errorText(err, "Upload failed"), "err"); return null; } finally { setBusy(""); }
  };
  const insertImage = async (e) => { const url = await upload(e.target.files?.[0]); e.target.value = ""; if (url) edit((s) => ({ text: `\n\n![${s || "describe the image"}](${url})\n\n`, from: 4, to: 4 + (s || "describe the image").length })); };
  const setCover = async (e) => { const url = await upload(e.target.files?.[0]); e.target.value = ""; if (url) set({ coverImage: url }); };

  const applySample = () => { setForm({ ...EMPTY, ...SAMPLE }); setDirty(true); setSlugTouched(true); setAskSample(false); };
  const useSample = () => (form.content.trim() ? setAskSample(true) : applySample());

  const save = async (status) => {
    setBusy(status);
    try {
      const body = { ...form, status, publishedAt: status === "published" && form.publishedAt ? new Date(form.publishedAt).toISOString() : undefined };
      const { data } = isNew ? await api.post("/posts", body) : await api.put(`/posts/${id}`, body);
      setDirty(false);
      const p = data.post;
      toast(status === "published" ? (new Date(p.publishedAt) > new Date() ? "Scheduled. It will appear on the website on that date." : "Published to your website") : "Draft saved");
      if (isNew) nav(`/blog/${p._id}`, { replace: true }); else setForm((f) => ({ ...f, slug: p.slug, status: p.status, publishedAt: toLocal(p.publishedAt) }));
    } catch (err) { toast(errorText(err, "Could not save the article"), "err"); } finally { setBusy(""); }
  };

  if (loading) return <Skeleton n={5} h={60} />;
  if (error) return <ErrorNote text={error} />;
  const published = form.status === "published";

  return (
    <>
      <div className="page-head">
        <div><h1>{isNew ? "New article" : "Edit article"}</h1><p><Link to="/blog">← All articles</Link>{published && form.slug ? <> · <a href={`${SITE_URL}/blog/${form.slug}`} target="_blank" rel="noopener noreferrer">View on website</a></> : null}</p></div>
        <div className="row">
          <button className="btn" onClick={useSample}><i className="fa-solid fa-wand-magic-sparkles" /> Use sample article</button>
          <button className="btn" onClick={() => save("draft")} disabled={!!busy}>{busy === "draft" ? "Saving…" : published ? "Unpublish (save as draft)" : "Save draft"}</button>
          <button className="btn btn-primary" onClick={() => save("published")} disabled={!!busy}>{busy === "published" ? "Publishing…" : published ? "Update article" : form.publishedAt && new Date(form.publishedAt) > new Date() ? "Schedule" : "Publish now"}</button>
        </div>
      </div>

      <div className="editor">
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="field"><label htmlFor="b-title">Title</label>
              <input id="b-title" className="input" style={{ fontSize: 18, fontWeight: 700, minHeight: 50 }} maxLength={160} placeholder="A clear, specific headline" value={form.title}
                onChange={(e) => { const t = e.target.value; set({ title: t, ...(slugTouched ? {} : { slug: t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) }) }); }} /></div>
          </div>

          <div className="card">
            <div className="row" style={{ marginBottom: 12 }}>
              <div className="tabs"><button className={`tab ${tab === "write" ? "on" : ""}`} onClick={() => setTab("write")}>Write</button><button className={`tab ${tab === "preview" ? "on" : ""}`} onClick={() => setTab("preview")}>Preview</button></div>
              <span className="spacer" /><span className="small muted">{words} words · {readMinutes(form.content)} min read</span>
            </div>
            {tab === "write" ? (
              <>
                <div className="md-bar" role="toolbar" aria-label="Formatting">
                  <button type="button" title="Heading" onClick={() => line("## ")}>H2</button>
                  <button type="button" title="Sub-heading" onClick={() => line("### ", "Sub-heading")}>H3</button>
                  <button type="button" title="Bold" onClick={() => wrap("**")}><i className="fa-solid fa-bold" /></button>
                  <button type="button" title="Italic" onClick={() => wrap("*")}><i className="fa-solid fa-italic" /></button>
                  <button type="button" title="Link" onClick={link}><i className="fa-solid fa-link" /></button>
                  <button type="button" title="Bullet list" onClick={() => line("- ", "list item")}><i className="fa-solid fa-list-ul" /></button>
                  <button type="button" title="Numbered list" onClick={() => line("1. ", "list item")}><i className="fa-solid fa-list-ol" /></button>
                  <button type="button" title="Quote" onClick={() => line("> ", "quote")}><i className="fa-solid fa-quote-left" /></button>
                  <button type="button" title="Code" onClick={() => wrap("`")}><i className="fa-solid fa-code" /></button>
                  <button type="button" title="Insert image" onClick={() => fileRef.current?.click()} disabled={busy === "upload"}><i className={`fa-solid ${busy === "upload" ? "fa-spinner fa-spin" : "fa-image"}`} /></button>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={insertImage} />
                </div>
                <textarea ref={ta} className="textarea md-area" aria-label="Article body in Markdown" placeholder={"Write in Markdown.\n\n## A heading\nA paragraph with **bold** and a [link](https://example.com).\n\n- a list\n- of points"} value={form.content} onChange={(e) => set({ content: e.target.value })} />
              </>
            ) : (
              <article className="prose" style={{ minHeight: 300 }}>
                {form.coverImage && <img className="cover" src={form.coverImage} alt="" />}
                <h1 style={{ margin: "12px 0" }}>{form.title || "Untitled"}</h1>
                {form.content.trim() ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="muted">Nothing to preview yet.</p>}
              </article>
            )}
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Cover image</h3>
            {form.coverImage ? <img className="cover" src={form.coverImage} alt="Cover preview" /> : <div className="cover" style={{ display: "grid", placeItems: "center" }}><span className="small muted">No cover yet</span></div>}
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn btn-sm" onClick={() => coverRef.current?.click()} disabled={busy === "upload"}><i className="fa-solid fa-upload" /> {busy === "upload" ? "Uploading…" : "Upload"}</button>
              {form.coverImage && <button className="btn btn-sm" onClick={() => set({ coverImage: "" })}>Remove</button>}
              <input ref={coverRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={setCover} />
            </div>
            <div className="field" style={{ marginTop: 10 }}><label htmlFor="b-cover">or paste an image link</label><input id="b-cover" className="input" placeholder="https://…" value={form.coverImage} onChange={(e) => set({ coverImage: e.target.value })} /></div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Details</h3>
            <div className="grid" style={{ gap: 12 }}>
              <div className="field"><label htmlFor="b-slug">Web address</label><input id="b-slug" className="input" value={form.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }} placeholder="how-to-create-a-gst-invoice" /><small>{SITE_URL}/blog/{form.slug || "…"}</small></div>
              <div className="field"><label htmlFor="b-ex">Short summary</label><textarea id="b-ex" className="textarea" style={{ minHeight: 80 }} maxLength={320} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} /><small>{form.excerpt.length}/320 · shown on the blog page and when shared</small></div>
              <div className="field"><label htmlFor="b-tags">Tags</label><input id="b-tags" className="input" placeholder="gst, invoicing" value={form.tags} onChange={(e) => set({ tags: e.target.value })} /></div>
              <div className="field"><label htmlFor="b-author">Author</label><input id="b-author" className="input" maxLength={60} value={form.authorName} onChange={(e) => set({ authorName: e.target.value })} /></div>
              <div className="field"><label htmlFor="b-when">Publish on (optional)</label><input id="b-when" className="input" type="datetime-local" value={form.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} /><small>Leave empty to publish immediately. A future date schedules it.</small></div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Search engines</h3>
            <div className="grid" style={{ gap: 12 }}>
              <div className="field"><label htmlFor="b-st">SEO title</label><input id="b-st" className="input" maxLength={70} value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} placeholder={form.title} /><small>{form.seoTitle.length}/70</small></div>
              <div className="field"><label htmlFor="b-sd">SEO description</label><textarea id="b-sd" className="textarea" style={{ minHeight: 80 }} maxLength={170} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} placeholder={form.excerpt} /><small>{form.seoDescription.length}/170</small></div>
            </div>
          </div>
        </div>
      </div>
      <Modal open={askSample} onClose={() => setAskSample(false)} title="Replace your text with the sample?"
        footer={<><button className="btn" onClick={() => setAskSample(false)}>Keep my text</button><button className="btn btn-primary" onClick={applySample}>Use the sample</button></>}>
        <p>What you've written so far will be replaced by the ready-made sample article. You can edit it before publishing.</p>
      </Modal>
    </>
  );
};

export default BlogEditor;
