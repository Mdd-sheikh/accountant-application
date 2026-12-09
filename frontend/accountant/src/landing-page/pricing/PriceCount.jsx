import React, { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/**
 * A price that counts up from 0 to `value` when it first scrolls into view, and again every time `value` changes
 * (for example when the visitor switches between Monthly and Yearly). The finished number is also drawn invisibly,
 * so the space it needs is reserved and nothing around it jumps while the digits change.
 */
const PriceCount = ({ value, prefix = "", suffix = "", duration = 1.25, className = "" }) => {
  const root = useRef(null);
  const live = useRef(null);
  const inView = useInView(root, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const text = (v) => `${prefix}${Math.round(v)}${suffix}`;

  useEffect(() => {
    const el = live.current;
    if (!el) return undefined;
    if (reduce) { el.textContent = text(value); return undefined; }
    if (!inView) { el.textContent = text(0); return undefined; }
    const run = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],                                  // fast at first, then it settles on the final number
      onUpdate: (v) => { el.textContent = text(v); },
      onComplete: () => { el.textContent = text(value); },
    });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, prefix, suffix, inView, reduce, duration]);

  return (
    <span ref={root} className={`pr-num ${className}`}>
      <span className="pr-ghost" aria-hidden="true">{text(value)}</span>
      <span className="pr-live" ref={live} aria-hidden="true">{text(0)}</span>
      <span className="pr-sr">{text(value)}</span>
    </span>
  );
};

export default PriceCount;
