import React from "react";
import "./Billing.css";
import SubscriptionPanel from "./SubscriptionPanel";

const Billing = () => (
  <div className="bl">
    <div className="ac-page-head">
      <div>
        <h1>Plan &amp; billing</h1>
        <p>See your plan, when it expires, and buy or renew in a minute.</p>
      </div>
    </div>
    <SubscriptionPanel />
  </div>
);

export default Billing;
