import React, { useState } from "react";
import { Link } from "react-router-dom";

/** "Heads up" panel in the editor: mistakes and oddities found while you type. Never blocks saving. */
export const SmartChecks = ({ issues }) => {
  const [hidden, setHidden] = useState(false);
  if (!issues?.length) return null;
  const serious = issues.filter((i) => i.severity !== "info");
  const tips = issues.filter((i) => i.severity === "info");

  return (
    <section className={`de-checks ${serious.some((i) => i.severity === "error") ? "has-error" : serious.length ? "has-warn" : "only-tips"}`} aria-live="polite">
      <header>
        <b>
          <i className={`fa-solid ${serious.length ? "fa-triangle-exclamation" : "fa-lightbulb"}`} />
          {serious.length ? `${serious.length} thing${serious.length === 1 ? "" : "s"} to check` : `${tips.length} tip${tips.length === 1 ? "" : "s"}`}
        </b>
        <button type="button" onClick={() => setHidden((h) => !h)}>{hidden ? "Show" : "Hide"}</button>
      </header>
      {!hidden && (
        <ul>
          {[...serious, ...tips].map((i, n) => (
            <li key={`${i.code}-${n}`} className={i.severity}>
              <i className={`fa-solid ${i.severity === "error" ? "fa-circle-xmark" : i.severity === "warn" ? "fa-triangle-exclamation" : "fa-circle-info"}`} />
              <span>{i.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

/** Shown under the customer when they have a record of paying late. */
export const RiskBanner = ({ risk, message, customerId }) => {
  if (!risk || !message) return null;
  const tone = risk.level === "risky" ? "red" : "amber";
  return (
    <div className={`de-risk ${tone}`} role="status">
      <i className="fa-solid fa-user-clock" />
      <div>
        <b>{risk.level === "risky" ? "Risky payer" : "Pays a little late"} · score {risk.score}/100</b>
        <p>{message} Consider asking for an advance or shorter payment terms.</p>
        {customerId && <Link to={`/503/ledger/${customerId}`}>View their ledger →</Link>}
      </div>
    </div>
  );
};
