import React, { useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { compactINR, formatINR } from "../../utils/format";

/** Tween a number when it changes (respects reduced motion). */
export const AnimatedNumber = ({ value, format = (v) => v }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const prev = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduce) {
      node.textContent = format(value);
      prev.current = value;
      return;
    }
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => (node.textContent = format(v)),
    });
    prev.current = value;
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce]);

  return <span ref={ref}>{format(0)}</span>;
};

// round the axis maximum to a "nice" number so ticks read well
const niceMax = (max) => {
  if (max <= 0) return 1000;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
};

/** 12-month billed (bars) vs received (line) chart, hand-drawn in SVG. */
export const RevenueChart = ({ data }) => {
  const [hover, setHover] = useState(null);
  const reduce = useReducedMotion();

  const W = 720, H = 280;
  const pad = { l: 56, r: 12, t: 16, b: 34 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;

  const max = niceMax(Math.max(...data.map((d) => Math.max(d.sales, d.received)), 0));
  const y = (v) => pad.t + ih - (v / max) * ih;
  const slot = iw / data.length;
  const barW = Math.min(30, slot * 0.56);
  const x = (i) => pad.l + slot * i + slot / 2;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.received)}`).join(" ");
  const empty = data.every((d) => d.sales === 0 && d.received === 0);

  return (
    <div className="hm-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly sales and payments received">
        <defs>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#485EB0" />
            <stop offset="100%" stopColor="rgba(72,94,176,0.55)" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(72,94,176,0.12)" strokeDasharray={t === 0 ? "0" : "4 4"} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="hm-axis hm-yl">{compactINR(t)}</text>
          </g>
        ))}

        {data.map((d, i) => {
          const h = Math.max(0, ih - (y(d.sales) - pad.t));
          return (
            <g key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih + 4} fill={hover === i ? "rgba(72,94,176,0.06)" : "transparent"} />
              <motion.rect
                x={x(i) - barW / 2}
                width={barW}
                rx="6"
                fill="url(#barGrad)"
                opacity={hover === null || hover === i ? 1 : 0.55}
                initial={reduce ? false : { y: pad.t + ih, height: 0 }}
                animate={{ y: pad.t + ih - h, height: h }}
                transition={{ duration: 0.7, delay: i * 0.04, ease: "easeOut" }}
              />
              <text x={x(i)} y={H - 10} textAnchor="middle" className={`hm-axis hm-xl hm-xl-${i % 2}`}>{d.label}</text>
            </g>
          );
        })}

        <motion.path
          d={line}
          fill="none"
          stroke="#485EB0"
          strokeDasharray="7 5"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 0.3 }}
        />
        {data.map((d, i) => (
          <circle key={d.key} cx={x(i)} cy={y(d.received)} r={hover === i ? 5 : 3} fill="#ffffff" stroke="#485EB0" strokeWidth="2" />
        ))}
      </svg>

      {hover !== null && (
        <div className="hm-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{data[hover].label} {data[hover].year}</strong>
          <span><i style={{ background: "#485EB0" }} /> Billed {formatINR(data[hover].sales)}</span>
          <span><i style={{ background: "#485EB0" }} /> Received {formatINR(data[hover].received)}</span>
          <span className="muted">{data[hover].count} invoice{data[hover].count === 1 ? "" : "s"}</span>
        </div>
      )}

      {empty && <div className="hm-chart-empty">Your sales chart will appear here after your first invoice.</div>}

      <div className="hm-legend">
        <span><i style={{ background: "#485EB0" }} /> Billed</span>
        <span><i style={{ background: "#485EB0" }} /> Received</span>
      </div>
    </div>
  );
};

const COLORS = { paid: "#485EB0", partial: "rgba(72,94,176,0.66)", unpaid: "rgba(72,94,176,0.4)", overdue: "rgba(72,94,176,0.18)" };
const LABELS = { paid: "Paid", partial: "Partially paid", unpaid: "Unpaid", overdue: "Overdue" };

/** Invoice status split as a donut. */
export const StatusDonut = ({ breakdown }) => {
  const entries = Object.entries(breakdown);
  const total = entries.reduce((s, [, v]) => s + v.count, 0);
  const R = 52, C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="hm-donut">
      <div className="hm-donut-ring">
        <svg viewBox="0 0 140 140" role="img" aria-label="Invoice status split">
          <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(72,94,176,0.12)" strokeWidth="16" />
          {total > 0 && entries.map(([key, v]) => {
            const len = (v.count / total) * C;
            const seg = (
              <motion.circle
                key={key}
                cx="70" cy="70" r={R}
                fill="none"
                stroke={COLORS[key]}
                strokeWidth="16"
                strokeDasharray={`${Math.max(len - 2, 0)} ${C}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6 }}
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="hm-donut-center">
          <strong>{total}</strong>
          <span>invoices</span>
        </div>
      </div>

      <ul className="hm-donut-legend">
        {entries.map(([key, v]) => (
          <li key={key}>
            <i style={{ background: COLORS[key] }} />
            <span>{LABELS[key]}</span>
            <b>{v.count}</b>
            <small>{compactINR(v.amount)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
};
