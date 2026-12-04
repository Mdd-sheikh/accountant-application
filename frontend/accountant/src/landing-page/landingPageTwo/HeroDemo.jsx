import React, { useContext, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Context } from "../../context/Context";
import "./HeroDemo.css";

/**
 * Cartoon story for the hero (all sample data). Three short stories, one per Smart Fill input:
 *   SPEAK  the owner talks to the app            (Premium)
 *   SNAP   the owner photographs a handwritten list
 *   PASTE  the owner pastes a WhatsApp order
 * Each one: invoice builds in the app chat → owner cheers → invoice is sent → the customer walks in,
 * pays in one tap and is happy → the customer texts a friend "try Bookwisely" → the friend joins → CTA.
 *
 * Everything on screen is derived from ONE clock (`t`, in ms) so pause, replay and scrubbing just work.
 */

const OWNER = { shirt: "#485EB0", pants: "#485EB0", pants2: "#485EB0", skin: "rgba(72,94,176,0.22)", skin2: "rgba(72,94,176,0.22)", hair: "#485EB0" };

const ACTS = [
  {
    key: "voice", label: "Speak", icon: "fa-microphone", kind: "say",
    caption: "Speak it: say the invoice out loud (Premium)",
    input: "Bill Sharma Traders: 2 blue widgets at 500, consulting 5000, GST 18%.",
    customer: "Sharma Traders", total: "₹7,080",
    rows: [["Blue Widget × 2", "₹1,000"], ["Consulting", "₹5,000"], ["GST 18%", "₹1,080"]],
    colors: { shirt: "rgba(72,94,176,0.22)", pants: "#485EB0", pants2: "#485EB0", skin: "rgba(72,94,176,0.22)", skin2: "rgba(72,94,176,0.22)", hair: "#485EB0" },
    micIcon: "fa-microphone", idle: "Tap and speak", busy: "Listening…",
  },
  {
    key: "photo", label: "Snap", icon: "fa-camera", kind: "paper",
    caption: "Snap it: read a handwritten list or a bill (Standard & Premium)",
    input: "Rice 10 kg - 600\nDal 5 kg - 500\nOil 2 L - 300\nGST 5%",
    customer: "Meena Stores", total: "₹1,470",
    rows: [["Rice 10 kg", "₹600"], ["Dal 5 kg", "₹500"], ["Oil 2 L", "₹300"], ["GST 5%", "₹70"]],
    colors: { shirt: "#485EB0", pants: "#485EB0", pants2: "#485EB0", skin: "rgba(72,94,176,0.22)", skin2: "rgba(72,94,176,0.22)", hair: "#485EB0", longHair: true },
    micIcon: "fa-camera", idle: "Point at the bill", busy: "Scanning…",
  },
  {
    key: "paste", label: "Paste", icon: "fa-paste", kind: "msg",
    caption: "Paste it: turn a WhatsApp order into an invoice (Standard & Premium)",
    input: "Hi, Verma Hardware here. Please bill 20 bags cement @ 400 and 4 L paint for 2000. GST 18%.",
    customer: "Verma Hardware", total: "₹11,800",
    rows: [["Cement × 20", "₹8,000"], ["Paint 4 L", "₹2,000"], ["GST 18%", "₹1,800"]],
    colors: { shirt: "#485EB0", pants: "#485EB0", pants2: "#485EB0", skin: "rgba(72,94,176,0.22)", skin2: "rgba(72,94,176,0.22)", hair: "#485EB0" },
    micIcon: "fa-paste", idle: "Paste a message", busy: "Pasting…",
  },
];

// every moment of one story, in ms
const timeline = (a) => {
  const L = a.input.length, n = a.rows.length + 1;
  const wake = 1900, input = 2800;
  const inputEnd = input + L * 45 + 600;
  const dotsEnd = inputEnd + 1000;
  const created = dotsEnd + n * 420 + 700;
  const send = created + 1900;
  const pay = send + 2000;
  const paidAt = pay + 1100;
  const happy = pay + 2400;
  const share = happy + 4200;
  const exit = share + 7400;
  return { L, n, wake, input, inputEnd, dotsEnd, created, send, pay, paidAt, happy, bubS: happy + 500, bubO: happy + 2200, share, exit, end: exit + 1600 };
};
const phaseAt = (t, T) =>
  t >= T.exit ? 9 : t >= T.share ? 8 : t >= T.happy ? 7 : t >= T.pay ? 6 : t >= T.send ? 5 : t >= T.created ? 4 : t >= T.inputEnd ? 3 : t >= T.input ? 2 : t >= T.wake ? 1 : 0;
const finalT = (a) => timeline(a).share + 5000;     // a good still frame for "reduce motion"

/* A cartoon person. `flip` mirrors them so they face the other way. */
const Char = ({ colors, flip, walking, cheer, speaking, happy }) => (
  <svg className={`cd-char ${flip ? "flip" : ""} ${walking ? "walk" : ""} ${cheer ? "cheer" : ""}`} viewBox="0 0 240 400">
    <g className="cd-leg a" style={{ transformOrigin: "100px 270px" }}>
      <rect x="88" y="268" width="26" height="100" rx="12" fill={colors.pants} />
      <ellipse cx="97" cy="374" rx="22" ry="11" fill="#485EB0" />
    </g>
    <g className="cd-leg b" style={{ transformOrigin: "140px 270px" }}>
      <rect x="126" y="268" width="26" height="100" rx="12" fill={colors.pants2} />
      <ellipse cx="143" cy="374" rx="22" ry="11" fill="#485EB0" />
    </g>

    <g className="cd-body">
      <g className="cd-arm2" style={{ transformOrigin: "166px 178px" }}>
        <path d="M166 178 Q 200 205 196 250" stroke={colors.shirt} strokeWidth="26" strokeLinecap="round" fill="none" />
        <circle cx="196" cy="256" r="14" fill={colors.skin} />
      </g>

      <rect x="68" y="146" width="104" height="138" rx="38" fill={colors.shirt} />
      <path d="M104 146 L120 172 L136 146 Z" fill="rgba(72,94,176,0.12)" />
      <rect x="106" y="120" width="28" height="34" rx="12" fill={colors.skin} />
      <path d="M80 182 Q 36 190 6 236" stroke={colors.shirt} strokeWidth="26" strokeLinecap="round" fill="none" />

      <g className="cd-head">
        {colors.longHair && <><ellipse cx="68" cy="118" rx="18" ry="48" fill={colors.hair} /><ellipse cx="172" cy="118" rx="18" ry="48" fill={colors.hair} /></>}
        <circle cx="120" cy="86" r="52" fill={colors.skin} />
        <ellipse cx="70" cy="92" rx="8" ry="12" fill={colors.skin2} />
        <ellipse cx="170" cy="92" rx="8" ry="12" fill={colors.skin2} />
        <path d="M66 82 Q 66 30 120 30 Q 176 30 174 82 Q 160 56 120 56 Q 80 56 66 82 Z" fill={colors.hair} />
        <g className="cd-eyes">
          <circle cx="100" cy="90" r="6" fill="#485EB0" />
          <circle cx="140" cy="90" r="6" fill="#485EB0" />
          <circle cx="102" cy="88" r="2" fill="#ffffff" />
          <circle cx="142" cy="88" r="2" fill="#ffffff" />
        </g>
        <circle cx="88" cy="108" r="8" fill="rgba(72,94,176,0.22)" opacity=".55" />
        <circle cx="152" cy="108" r="8" fill="rgba(72,94,176,0.22)" opacity=".55" />
        {speaking ? (
          <ellipse className="cd-mouth" cx="120" cy="112" rx="11" ry="9" fill="#485EB0" />
        ) : happy ? (
          <path d="M96 104 Q 120 140 144 104 Z" fill="#485EB0" stroke="#485EB0" strokeWidth="3" strokeLinejoin="round" />
        ) : (
          <path d="M104 108 Q 120 124 136 108" stroke="#485EB0" strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
      </g>
    </g>
  </svg>
);

const HeroDemo = () => {
  const reduce = useReducedMotion();
  const { setShowLoginPopUp } = useContext(Context);
  const [s, setS] = useState({ act: 0, t: reduce ? finalT(ACTS[0]) : 0, run: 0 });
  const [paused, setPaused] = useState(false);

  // the one clock: 50 ms ticks, moves on to the next story when this one ends
  useEffect(() => {
    if (reduce || paused) return undefined;
    const id = setInterval(() => {
      setS((p) => {
        const nt = p.t + 50;
        return nt >= timeline(ACTS[p.act]).end ? { act: (p.act + 1) % ACTS.length, t: 0, run: p.run + 1 } : { ...p, t: nt };
      });
    }, 50);
    return () => clearInterval(id);
  }, [reduce, paused]);

  const a = ACTS[s.act];
  const T = timeline(a);
  const t = s.t;
  const phase = phaseAt(t, T);

  // ── everything below is derived from t ──
  const said = Math.max(0, Math.min(T.L, Math.floor((t - T.input) / 45)));
  const typing = phase === 2 && said < T.L;
  const dots = t >= T.inputEnd && t < T.dotsEnd;
  const rowsShown = t < T.dotsEnd ? 0 : Math.min(T.n, Math.floor((t - T.dotsEnd) / 420));
  const paid = t >= T.paidAt;
  const flash = a.kind === "paper" && t >= T.inputEnd - 500 && t < T.inputEnd - 150;
  const ownerWalking = t < 1800 || phase === 9;
  const customerWalking = (phase === 5 && t < T.send + 1700) || phase === 9;
  const small = phase >= 5;
  const customerHere = phase >= 5 && phase <= 8;
  const owner = {
    awake: phase >= 1 && phase <= 8,
    cheer: phase === 4 || phase === 7,
    happy: phase >= 4 && phase <= 8,
  };
  const share = Math.floor((t - T.share) / 1800) + 1;                // 1..3 once phase 8 starts
  const shareStep = phase >= 8 ? Math.min(3, Math.max(0, phase === 9 ? 3 : share)) : 0;
  const inputShown = a.kind === "say" ? phase >= 2 : said >= T.L;     // first bubble inside the phone

  const go = (i) => setS((p) => ({ act: i, t: reduce ? finalT(ACTS[i]) : 0, run: p.run + 1 }));
  const replay = () => setS((p) => ({ ...p, t: reduce ? finalT(a) : 0, run: p.run + 1 }));

  return (
    <div className="cdw">
      <div className="cd">
        <p className="cd-sr">
          Animated story. A shop owner makes an invoice in the Bookwisely app by {a.key === "voice" ? "speaking" : a.key === "photo" ? "photographing a handwritten list" : "pasting a WhatsApp message"}.
          The invoice is sent, the customer pays in one tap, and then tells a friend to try Bookwisely.
        </p>
        <div className="cd-sky" aria-hidden="true"><span className="cd-cloud c1" /><span className="cd-cloud c2" /></div>
        <div className="cd-ground" aria-hidden="true" />
        {flash && <div className="cd-flash" aria-hidden="true" />}

        {/* what the customer said / wrote / sent */}
        <div className={`cd-say ${a.kind} ${phase === 2 || phase === 3 ? "on" : ""} ${flash ? "shot" : ""}`} aria-hidden="true">
          {a.kind === "msg" && <b className="cd-who">{a.customer} <em>message</em></b>}
          {a.kind === "paper" && <b className="cd-who">Handwritten list</b>}
          <span>{a.input.slice(0, said)}</span>{typing && <span className="cd-caret" />}
        </div>

        {/* ───────── the business owner (comes from the right) ───────── */}
        <motion.div
          key={`o${s.run}`}
          className="cd-actor"
          style={{ originX: 1, originY: 1 }}
          initial={{ x: reduce ? "0%" : "115%", scale: reduce && small ? 0.56 : 1 }}
          animate={{ x: phase === 9 ? "115%" : "0%", scale: small ? 0.56 : 1 }}
          transition={{
            x: phase === 9 ? { duration: 1.3, ease: "easeIn" } : { duration: 1.8, ease: "easeOut" },
            scale: { duration: 0.7, ease: "easeInOut" },
          }}
          aria-hidden="true"
        >
          <div className="cd-shadow" />
          <Char colors={OWNER} walking={ownerWalking} cheer={owner.cheer} speaking={a.kind === "say" && typing} happy={owner.happy} />

          <div className={`cd-phone ${ownerWalking ? "walk" : ""}`}>
            <div className="cd-ph">
              <i className="cd-notch" />
              <div className="cd-screen">
                <div className={`cd-off ${owner.awake ? "gone" : ""}`}><span>B</span></div>

                <div className="cd-appbar">
                  <span className="cd-logo">B</span><strong>Bookwisely</strong>
                  <em><i className="fa-solid fa-wand-magic-sparkles" /> Smart Fill</em>
                </div>

                <div className="cd-chat">
                  {inputShown && a.kind === "say" && (
                    <div className="cd-msg me">
                      <i className="fa-solid fa-microphone" />
                      <span className={`cd-wave ${typing ? "live" : ""}`}>{Array.from({ length: 12 }).map((_, i) => <b key={i} style={{ animationDelay: `${i * 0.07}s` }} />)}</span>
                      <small>0:04</small>
                    </div>
                  )}
                  {inputShown && a.kind === "paper" && (
                    <div className="cd-msg me"><i className="fa-solid fa-camera" /> Photo of the list <span className="cd-thumb" /></div>
                  )}
                  {inputShown && a.kind === "msg" && (
                    <div className="cd-msg me cd-clamp"><i className="fa-solid fa-paste" /> {a.input}</div>
                  )}
                  {phase >= 3 && (
                    <div className="cd-msg bot">
                      {dots ? <span className="cd-dots"><b /><b /><b /></span>
                        : paid ? <><i className="fa-solid fa-circle-check cd-okic" /> Payment received <strong>{a.total}</strong></>
                        : <>Got it! Invoice for <strong>{a.customer}</strong></>}
                    </div>
                  )}
                  {phase >= 3 && !dots && (
                    <div className="cd-inv">
                      <div className="cd-inv-h">
                        <small>INVOICE</small>
                        <span className={phase >= 4 ? "ok" : ""}>{paid ? "Paid ✓" : phase >= 4 ? "Created ✓" : "Draft"}</span>
                      </div>
                      {a.rows.map((r, i) => (
                        <div key={r[0]} className={`cd-r ${rowsShown > i ? "in" : ""}`}><span>{r[0]}</span><span>{r[1]}</span></div>
                      ))}
                      <div className={`cd-r cd-t ${rowsShown > a.rows.length ? "in" : ""}`}><span>Total</span><span>{a.total}</span></div>
                      <div className={`cd-send ${phase >= 4 ? "on" : ""}`}>
                        <i className="fa-brands fa-whatsapp" /> {phase >= 5 ? "Sent to customer" : phase >= 4 ? "Sending…" : "Send on WhatsApp"}
                      </div>
                    </div>
                  )}
                </div>

                <div className="cd-mic">
                  <span className={`cd-mic-btn ${typing ? "live" : ""}`}><i className={`fa-solid ${a.micIcon}`} /></span>
                  <small>{typing ? a.busy : phase >= 3 ? "Done" : a.idle}</small>
                </div>
              </div>
            </div>
            <i className="cd-fing f1" /><i className="cd-fing f2" /><i className="cd-fing f3" />
          </div>

          {phase === 4 && <div className="cd-party">{Array.from({ length: 10 }).map((_, i) => <i key={i} style={{ "--i": i }} />)}</div>}
        </motion.div>

        {/* the invoice flying across to the customer */}
        {phase === 5 && t < T.send + 1900 && (
          <div className="cd-fly" aria-hidden="true">
            <i className="fa-solid fa-file-invoice-dollar" />
            <span /><span /><span />
          </div>
        )}

        {/* ───────── the customer (comes from the left) ───────── */}
        <motion.div
          key={`c${s.run}`}
          className="cd-actor cd-actor-2"
          style={{ originX: 0, originY: 1, scale: 0.5 }}
          initial={{ x: "-140%" }}
          animate={{ x: customerHere ? "0%" : "-140%" }}
          transition={customerHere ? { duration: 1.6, ease: "easeOut" } : { duration: 1.3, ease: "easeIn" }}
          aria-hidden="true"
        >
          <div className="cd-shadow s2" />
          <Char colors={a.colors} flip walking={customerWalking} cheer={phase === 7} happy={paid} />

          <div className="cd-phone p2">
            <div className="cd-ph">
              <i className="cd-notch" />
              <div className="cd-screen sh">
                <div className="sh-time">9:41</div>
                <div className={`sh-card ${phase >= 6 ? "in" : ""} ${paid ? "paid" : ""}`}>
                  <small><i className="fa-solid fa-file-invoice-dollar" /> New invoice · Bookwisely</small>
                  <strong>{a.total}</strong>
                  <span>INV-0042 · due in 15 days</span>
                  <div className="sh-btn">{paid ? <><i className="fa-solid fa-circle-check" /> Paid</> : "Pay now"}</div>
                </div>
                {paid && <div className="sh-thanks"><i className="fa-solid fa-heart" /> Thank you!</div>}
              </div>
            </div>
            <i className="cd-fing f1 l" /><i className="cd-fing f2 l" /><i className="cd-fing f3 l" />
          </div>
        </motion.div>

        {phase === 7 && (
          <div className="cd-hearts" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => <i key={i} className="fa-solid fa-heart" style={{ "--i": i }} />)}
          </div>
        )}

        {/* happy customer tells others, owner agrees */}
        <div className={`cd-talk s ${phase === 7 && t >= T.bubS ? "on" : ""}`} aria-hidden="true">So easy! I paid in one tap.</div>
        <div className={`cd-talk o ${phase === 7 && t >= T.bubO ? "on" : ""}`} aria-hidden="true">Made it in seconds with Bookwisely.</div>

        {/* the customer texts a friend, the friend joins */}
        <div className={`cd-share ${phase === 8 ? "on" : ""}`} aria-hidden="true">
          <div className="cd-share-h"><span>R</span><div><strong>Friend</strong><small>online</small></div></div>
          <div className="cd-share-b">
            {shareStep >= 1 && <p className="me">Try Bookwisely! Make invoices by voice, photo or message.</p>}
            {shareStep >= 2 && <p className="fr">Whoa, that's smart. Signing up now!</p>}
            {shareStep >= 3 && <p className="sys"><i className="fa-solid fa-circle-check" /> Your friend joined Bookwisely</p>}
          </div>
        </div>
        {phase === 8 && shareStep >= 3 && (
          <button type="button" className="cd-cta" onClick={() => setShowLoginPopUp && setShowLoginPopUp(true)}>
            Start free <i className="fa-solid fa-arrow-right" />
          </button>
        )}
      </div>

      {/* ───────── controls ───────── */}
      <div className="cd-ctl">
        <div className="cd-tabs" role="tablist" aria-label="Choose a story">
          {ACTS.map((x, i) => (
            <button key={x.key} type="button" role="tab" aria-selected={s.act === i} className={s.act === i ? "on" : ""} onClick={() => go(i)}>
              <i className={`fa-solid ${x.icon}`} /> {x.label}
            </button>
          ))}
        </div>
        <div className="cd-play">
          {!reduce && (
            <button type="button" onClick={() => setPaused((v) => !v)} aria-label={paused ? "Play the story" : "Pause the story"}>
              <i className={`fa-solid ${paused ? "fa-play" : "fa-pause"}`} />
            </button>
          )}
          <button type="button" onClick={replay} aria-label="Replay this story"><i className="fa-solid fa-rotate-right" /></button>
        </div>
        <input
          className="cd-seek" type="range" min={0} max={T.end} step={50} value={Math.min(t, T.end)}
          onChange={(e) => { const v = Number(e.target.value); setS((p) => ({ ...p, t: v })); }}
          aria-label="Story progress"
          style={{ "--p": `${Math.min(100, (t / T.end) * 100)}%` }}
        />
        <p className="cd-cap">{a.caption}</p>
      </div>
    </div>
  );
};

export default HeroDemo;
