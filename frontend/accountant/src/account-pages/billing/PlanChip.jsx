import React, { useContext } from "react";
import { NavLink } from "react-router-dom";
import "./Billing.css";
import { Context } from "../../context/Context";

/** Small usage card at the bottom of the sidebar. */
const PlanChip = () => {
  const { planInfo, openUpgrade } = useContext(Context);
  if (!planInfo) return null;

  const inv = planInfo.invoices;
  const pct = inv.limit ? Math.min(100, Math.round((inv.used / inv.limit) * 100)) : 0;

  return (
    <div className="pc">
      <div className="pc-top">
        <NavLink to="/503/billing" title="Plan & billing"><b>{planInfo.planName}</b> plan</NavLink>
        {planInfo.suggested && planInfo.canPay !== false && (
          <button className="pc-up" onClick={() => openUpgrade({ message: "Choose a plan to keep working without limits.", upgradeTo: planInfo.suggested })}>Upgrade</button>
        )}
      </div>
      {inv.limit != null ? (
        <>
          <div className="bl-bar sm"><i className={pct >= 100 ? "full" : pct >= 80 ? "warn" : ""} style={{ width: `${pct}%` }} /></div>
          <small>{inv.used} of {inv.limit} invoices{inv.period === "month" ? " this month" : " used"}</small>
        </>
      ) : (
        <small>Unlimited invoices</small>
      )}
    </div>
  );
};

export default PlanChip;
