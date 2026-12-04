import React, { useEffect, useRef } from "react";

/**
 * A 24-hour clock that follows the scroll. While the block passes through the screen the hand sweeps once round the dial
 * (midnight at the top), a ring fills behind it, and the time under the hand changes. The first half is a quiet grey; at
 * 50% everything turns the brand blue. The two events beside it light up when the hand reaches their time.
 * It is drawn in SVG and updated directly (no re-render per scroll step). With reduced motion it shows the finished state.
 */
const C = 160;            // centre of the dial (viewBox 0 0 320 320)
const R = 128;            // radius of the ring
const CIRC = 2 * Math.PI * R;
const EVENTS = [
  { h: 21 + 14 / 60, time: "21:14", title: "A customer opens your invoice", text: "The link you shared works at any hour. They see the PDF and a UPI QR code before you unlock the shop." },
  { h: 22 + 40 / 60, time: "22:40", title: "A late order becomes an invoice", text: "Paste the WhatsApp message into Smart fill and the draft is ready to check, so billing is done before you sleep." },
];
const pt = (deg, r) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];
const hhmm = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

const ClockBlock = () => {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const hand = el.querySelector(".ck-hand");
    const arc = el.querySelector(".ck-arc");
    const readout = el.querySelector(".ck-time");
    const state = el.querySelector(".ck-state");
    const dots = [...el.querySelectorAll(".ck-dot")];
    const cards = [...el.querySelectorAll(".ck-event")];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    const paint = (p) => {
      const deg = p * 360;
      hand.setAttribute("transform", `rotate(${deg} ${C} ${C})`);
      arc.setAttribute("stroke-dashoffset", String(CIRC * (1 - p)));
      const h = Math.min(23.99, p * 24);
      readout.textContent = hhmm(h);
      state.textContent = h >= 8 && h < 20 ? "Open" : "Closed";
      el.classList.toggle("is-blue", p >= 0.5);                       // the colour change at half way
      EVENTS.forEach((ev, i) => {
        const lit = p * 24 >= ev.h;
        dots[i].classList.toggle("is-lit", lit);
        cards[i].classList.toggle("is-lit", lit);
      });
    };

    if (calm.matches) { paint(1); return undefined; }

    const update = () => {
      const r = el.getBoundingClientRect();
      const centre = r.top + r.height / 2;
      const vh = window.innerHeight;
      // 0 when the block's centre enters at the bottom of the screen, 1 when it reaches the upper fifth
      paint(Math.min(1, Math.max(0, (vh * 0.95 - centre) / (vh * 0.75))));
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  const [ox1, oy1] = pt(120, R);      // 08:00
  const [ox2, oy2] = pt(300, R);      // 20:00

  return (
    <div className="ck" ref={root}>
      <div className="ck-dialwrap">
        <svg className="ck-dial" viewBox="0 0 320 320" role="img" aria-label="A 24-hour clock whose hand moves as you scroll. Opening hours are 08:00 to 20:00.">
          <circle cx={C} cy={C} r="150" className="ck-face" />
          <circle cx={C} cy={C} r={R} className="ck-track" />
          <path d={`M ${ox1.toFixed(2)} ${oy1.toFixed(2)} A ${R} ${R} 0 0 1 ${ox2.toFixed(2)} ${oy2.toFixed(2)}`} className="ck-open" />
          <circle cx={C} cy={C} r={R} className="ck-arc" strokeDasharray={CIRC} strokeDashoffset={CIRC} transform={`rotate(-90 ${C} ${C})`} />
          {Array.from({ length: 24 }, (_, h) => {
            const major = h % 6 === 0;
            const [x1, y1] = pt(h * 15, major ? 98 : 104);
            const [x2, y2] = pt(h * 15, 114);
            return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} className={major ? "ck-tick ck-major" : "ck-tick"} />;
          })}
          {[[0, "00"], [90, "06"], [180, "12"], [270, "18"]].map(([d, t]) => {
            const [x, y] = pt(d, 80);
            return <text key={t} x={x} y={y + 5} className="ck-label">{t}</text>;
          })}
          {EVENTS.map((ev, i) => {
            const [x, y] = pt(ev.h * 15, R);
            return <circle key={ev.time} cx={x} cy={y} r="8" className="ck-dot" data-i={i} />;
          })}
          <g className="ck-hand" transform={`rotate(0 ${C} ${C})`}>
            <line x1={C} y1={C + 16} x2={C} y2={C - 104} />
            <circle cx={C} cy={C - 104} r="5" />
          </g>
          <circle cx={C} cy={C} r="9" className="ck-hub" />
        </svg>
        <p className="ck-clockline" aria-live="off"><b className="ck-time">00:00</b><span className="ck-state">Closed</span></p>
        <p className="ck-legend">
          <span><i className="ck-pill ck-pill-open" /> Opening hours 08–20</span>
          <span><i className="ck-pill" /> Closed</span>
        </p>
        <p className="ck-cap">Example: a shop open 08:00 to 20:00</p>
      </div>

      <div className="ck-side">
        <span className="lp-eyebrow">After closing time</span>
        <h3>Bookwisely keeps working when you are closed</h3>
        <p>Your shared invoice link opens at any hour, and a late order turns into a draft invoice in seconds.</p>
        <div className="ck-events">
          {EVENTS.map((ev) => (
            <div key={ev.time} className="ck-event">
              <div className="ck-when"><b>{ev.time}</b><span>Closed</span></div>
              <h4>{ev.title}</h4>
              <p>{ev.text}</p>
            </div>
          ))}
        </div>
        <small className="ck-foot">Smart fill is on Standard and Premium.</small>
      </div>
    </div>
  );
};

export default ClockBlock;
