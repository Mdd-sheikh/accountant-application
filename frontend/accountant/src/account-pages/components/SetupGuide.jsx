import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import "./SetupGuide.css";
import { DEMO_CREATED_EVENT, OPEN_DEMO_EVENT, OPEN_GUIDE_EVENT } from "../../utils/guideEvents";

const KEY = (id) => `bw_guide_${id || "me"}`;          // value: "skipped" | "done"

const STEPS = [
  {
    key: "company", icon: "fa-building", route: "/503/company", target: '[data-guide="company-save"]',
    title: "Add your business",
    text: "Your business name, GSTIN and address are printed on every invoice you send.",
    tip: "Fill in the company name at least, then press the glowing Create company button.",
    done: (c) => c.companyList.length > 0, cta: "Open Company page",
  },
  {
    key: "customer", icon: "fa-user-plus", route: "/503/customer", target: '[data-guide="add-customer"]',
    title: "Add your first customer",
    text: "Customers are the people or businesses you bill. Add one now and reuse them every time.",
    tip: "Press Add customer, type a name and phone number, then save. On a phone you can also pick from your contacts.",
    done: (c) => c.UserCustomerData.length > 0, cta: "Open Parties page",
  },
  {
    key: "item", icon: "fa-box", route: "/503/item", target: '[data-guide="add-item"]',
    title: "Add what you sell",
    text: "Items remember your price, unit and GST rate, so invoices fill themselves in.",
    tip: "Press Add item, give it a name and price, then save. You can add more later.",
    done: (c) => c.items.length > 0, cta: "Open Items page",
  },
  {
    key: "invoice", icon: "fa-file-invoice", route: "/503/invoice/create", target: '[data-guide="save-invoice"]',
    title: "Create your first invoice",
    text: "Pick the customer, add the items, and send it on WhatsApp straight away.",
    tip: "Choose your customer, add an item line, then press Save & send. You can also tap Create from a message to speak or paste it.",
    done: (c) => c.invoices.length > 0, cta: "Start an invoice",
  },
];

/**
 * A first-run guide: walks a new owner through company, customer, item and first invoice,
 * moves on by itself when each step is done, and can be skipped at any time.
 */
const SetupGuide = () => {
  const ctx = useContext(Context);
  const { userinformation, planLoaded } = ctx;
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const uid = userinformation?._id;
  const [phase, setPhase] = useState("off");              // off | welcome | steps | finished
  const [skippedSteps, setSkippedSteps] = useState([]);
  const [mini, setMini] = useState(false);
  const decided = useRef(false);

  const remember = (v) => { try { localStorage.setItem(KEY(uid), v); } catch { /* private mode: it may show again next visit */ } };
  const recalled = () => { try { return localStorage.getItem(KEY(uid)); } catch { return null; } };

  const states = useMemo(() => STEPS.map((s) => ({ ...s, isDone: s.done(ctx) })), [ctx.companyList, ctx.UserCustomerData, ctx.items, ctx.invoices]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = states.find((s) => !s.isDone && !skippedSteps.includes(s.key));
  const doneCount = states.filter((s) => s.isDone).length;
  const isOwner = userinformation?._id && !userinformation?.ownerId;

  // decide once, after the account data has loaded, whether this person is a first-timer
  useEffect(() => {
    if (decided.current || !planLoaded || !isOwner) return;
    decided.current = true;
    if (recalled()) return;                                              // skipped or finished before
    const young = !userinformation?.createdAt || Date.now() - new Date(userinformation.createdAt).getTime() < 14 * 86400000;
    const allDone = states.every((s) => s.isDone);
    if (!young || allDone || ctx.invoices.length > 0) { if (allDone || ctx.invoices.length > 0) remember("done"); return; }
    setPhase(doneCount === 0 ? "welcome" : "steps");                     // already started? carry on without the greeting
  }, [planLoaded, isOwner]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Setup guide" in the account menu brings it back
  useEffect(() => {
    const open = () => {
      try { localStorage.removeItem(KEY(uid)); } catch { /* ignore */ }
      setSkippedSteps([]); setMini(false);
      setPhase(states.every((s) => s.isDone) ? "finished" : doneCount === 0 ? "welcome" : "steps");
    };
    window.addEventListener(OPEN_GUIDE_EVENT, open);
    return () => window.removeEventListener(OPEN_GUIDE_EVENT, open);
  }, [uid, states, doneCount]);

  // the demo was created: the guide has done its job
  useEffect(() => {
    const done = () => { remember("done"); setPhase("off"); document.querySelectorAll(".guide-pulse").forEach((n) => n.classList.remove("guide-pulse")); };
    window.addEventListener(DEMO_CREATED_EVENT, done);
    return () => window.removeEventListener(DEMO_CREATED_EVENT, done);
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const openDemo = () => { setPhase("off"); window.dispatchEvent(new Event(OPEN_DEMO_EVENT)); };

  // finished: nothing left to do or skip
  useEffect(() => {
    if (phase === "steps" && !current) { setPhase("finished"); remember("done"); }
  }, [phase, current]); // eslint-disable-line react-hooks/exhaustive-deps

  // a step was just completed: say so and take the person to the next one
  const lastKey = useRef(null);
  useEffect(() => {
    if (phase !== "steps" || !current) return;
    if (lastKey.current && lastKey.current !== current.key) {
      const before = STEPS.find((s) => s.key === lastKey.current);
      if (before && states.find((s) => s.key === before.key)?.isDone) {
        toast.success(`${before.title.replace(/^Add |^Create /, "").replace(/^your /, "")} done. Next: ${current.title.toLowerCase()}`);
        navigate(current.route);
      }
    }
    lastKey.current = current.key;
  }, [current?.key, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // make the button to press glow, and bring it into view
  const onRoute = !!current && pathname.startsWith(current.route);
  useEffect(() => {
    if (phase !== "steps" || !current || !onRoute) return undefined;
    let el = null, scrolled = false;
    const find = () => {
      const found = document.querySelector(current.target);
      if (found === el) return;
      el?.classList.remove("guide-pulse");
      el = found;
      if (el) { el.classList.add("guide-pulse"); if (!scrolled) { scrolled = true; el.scrollIntoView({ block: "center", behavior: "smooth" }); } }
    };
    find();
    const id = setInterval(find, 500);
    return () => { clearInterval(id); el?.classList.remove("guide-pulse"); };
  }, [phase, current?.key, onRoute]); // eslint-disable-line react-hooks/exhaustive-deps

  const skipGuide = () => { remember("skipped"); setPhase("off"); document.querySelectorAll(".guide-pulse").forEach((n) => n.classList.remove("guide-pulse")); };
  const start = () => { setPhase("steps"); if (current) navigate(current.route); };
  const finish = () => { remember("done"); setPhase("off"); navigate("/503/home"); };

  if (phase === "off") return null;

  // ---------- welcome ----------
  if (phase === "welcome") {
    return createPortal(
      <div className="sg-backdrop" role="dialog" aria-modal="true" aria-label="Welcome to Bookwisely">
        <div className="sg-welcome">
          <div className="sg-hero"><i className="fa-solid fa-rocket" /></div>
          <h2>Welcome to Bookwisely 👋</h2>
          <p>Let's get you ready to send your first invoice. It takes about 3 minutes, and we'll show you exactly where to click.</p>
          <ol className="sg-roadmap">
            {STEPS.map((s) => <li key={s.key}><i className={`fa-solid ${s.icon}`} /> {s.title}</li>)}
          </ol>
          <button type="button" className="sg-primary" onClick={start}>Start the guide <i className="fa-solid fa-arrow-right" /></button>
          <button type="button" className="sg-demo" onClick={openDemo}><i className="fa-solid fa-flask-vial" /> Or try it with demo data <small>(just say what you do)</small></button>
          <button type="button" className="sg-skip" onClick={skipGuide}>Skip guide, I'll explore myself</button>
        </div>
      </div>,
      document.body
    );
  }

  // ---------- all set ----------
  if (phase === "finished") {
    return createPortal(
      <div className="sg-backdrop" role="dialog" aria-modal="true" aria-label="Setup complete">
        <div className="sg-welcome">
          <div className="sg-hero ok"><i className="fa-solid fa-circle-check" /></div>
          <h2>You're all set! 🎉</h2>
          <p>Your business, a customer, an item and your first invoice are ready. Next, try these:</p>
          <ul className="sg-next">
            <li><i className="fa-brands fa-whatsapp" /> Send invoices on WhatsApp in one tap</li>
            <li><i className="fa-solid fa-bell" /> Turn on automatic payment reminders (Company page)</li>
            <li><i className="fa-solid fa-wand-magic-sparkles" /> Use <b>Ask</b> at the top to question your books by voice</li>
          </ul>
          <button type="button" className="sg-primary" onClick={finish}>Go to my dashboard</button>
        </div>
      </div>,
      document.body
    );
  }

  // ---------- step panel ----------
  const idx = states.findIndex((s) => s.key === current.key);
  if (mini) {
    return createPortal(
      <button type="button" className="sg-pill" onClick={() => setMini(false)}>
        <i className={`fa-solid ${current.icon}`} /> Guide: step {idx + 1} of {STEPS.length} <i className="fa-solid fa-chevron-up" />
      </button>,
      document.body
    );
  }

  return createPortal(
    <aside className="sg-panel" aria-label="Setup guide">
      <div className="sg-top">
        <span className="sg-count">Step {idx + 1} of {STEPS.length}</span>
        <div className="sg-top-btns">
          <button type="button" className="sg-icon" onClick={() => setMini(true)} aria-label="Minimise guide" title="Minimise"><i className="fa-solid fa-chevron-down" /></button>
          <button type="button" className="sg-skipguide" onClick={skipGuide}><i className="fa-solid fa-xmark" /> Skip guide</button>
        </div>
      </div>

      <div className="sg-dots" aria-hidden="true">
        {states.map((s) => <i key={s.key} className={s.isDone ? "done" : s.key === current.key ? "now" : skippedSteps.includes(s.key) ? "skip" : ""} />)}
      </div>

      <div className="sg-body">
        <span className="sg-ico"><i className={`fa-solid ${current.icon}`} /></span>
        <div>
          <h3>{current.title}</h3>
          <p>{current.text}</p>
        </div>
      </div>

      <p className="sg-tip"><i className="fa-solid fa-lightbulb" /> {onRoute ? current.tip : "Press the button below and we'll take you to the right page."}</p>

      <div className="sg-actions">
        {!onRoute && <button type="button" className="sg-primary" onClick={() => navigate(current.route)}>{current.cta} <i className="fa-solid fa-arrow-right" /></button>}
        <button type="button" className="sg-ghost" onClick={() => setSkippedSteps((s) => [...s, current.key])}>Skip this step</button>
        <button type="button" className="sg-ghost sg-demo-link" onClick={openDemo}><i className="fa-solid fa-flask-vial" /> Use demo data instead</button>
      </div>
    </aside>,
    document.body
  );
};

export default SetupGuide;
