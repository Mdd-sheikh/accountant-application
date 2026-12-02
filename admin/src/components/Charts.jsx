import React, { useState } from "react";

const nice = (max) => {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  const f = max / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
};

/** Bars (money or counts). data: [{ label, value, sub? }] */
export const BarChart = ({ data, format = (n) => n, height = 190, every = 1 }) => {
  const [hover, setHover] = useState(-1);
  const W = 640, H = height, pad = { l: 44, r: 8, t: 12, b: 26 };
  const max = nice(Math.max(1, ...data.map((d) => d.value)));
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const bw = iw / Math.max(1, data.length);
  const y = (v) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map((t) => t * max);
  return (
    <div className="tip">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart" onMouseLeave={() => setHover(-1)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} strokeDasharray={t ? "4 4" : "0"} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end">{format(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = Math.max(d.value ? 2 : 0, (d.value / max) * ih);
          return (
            <g key={d.label + i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={ih} fill="transparent" />
              <rect className="bar" x={pad.l + i * bw + bw * 0.15} y={pad.t + ih - h} width={bw * 0.7} height={h} rx={Math.min(5, bw * 0.3)} opacity={hover === -1 || hover === i ? 1 : 0.55} />
              {i % every === 0 && <text x={pad.l + i * bw + bw / 2} y={H - 8} textAnchor="middle">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      <div className="small muted" style={{ minHeight: 20, marginTop: 4 }}>
        {hover >= 0 ? <><b style={{ color: "#121212" }}>{data[hover].label}</b> · {format(data[hover].value)}{data[hover].sub ? ` · ${data[hover].sub}` : ""}</> : "Tap or hover a bar for the exact figure"}
      </div>
    </div>
  );
};

/** A smooth-ish line with soft area. data: [{ label, value }] */
export const LineChart = ({ data, format = (n) => n, height = 170, every = 1 }) => {
  const [hover, setHover] = useState(-1);
  const W = 640, H = height, pad = { l: 36, r: 12, t: 12, b: 26 };
  const max = nice(Math.max(1, ...data.map((d) => d.value)));
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const x = (i) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v) => pad.t + ih - (v / max) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${pad.t + ih} L${x(0)},${pad.t + ih} Z`;
  return (
    <div className="tip">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Line chart" onMouseLeave={() => setHover(-1)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}><line className="grid-line" x1={pad.l} x2={W - pad.r} y1={y(t * max)} y2={y(t * max)} strokeDasharray={t ? "4 4" : "0"} /><text x={pad.l - 6} y={y(t * max) + 4} textAnchor="end">{format(t * max)}</text></g>
        ))}
        <path className="area" d={area} />
        <path className="line" d={line} />
        {data.map((d, i) => (
          <g key={d.label + i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
            <rect x={x(i) - iw / data.length / 2} y={pad.t} width={iw / data.length} height={ih} fill="transparent" />
            {(hover === i || data.length <= 16) && <circle className="dot" cx={x(i)} cy={y(d.value)} r={hover === i ? 5 : 3} />}
            {i % every === 0 && <text x={x(i)} y={H - 8} textAnchor="middle">{d.label}</text>}
          </g>
        ))}
      </svg>
      <div className="small muted" style={{ minHeight: 20, marginTop: 4 }}>
        {hover >= 0 ? <><b style={{ color: "#121212" }}>{data[hover].label}</b> · {format(data[hover].value)}</> : "Tap or hover a point for the exact figure"}
      </div>
    </div>
  );
};
