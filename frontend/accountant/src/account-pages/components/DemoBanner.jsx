import React, { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";
import "./DemoDialog.css";

/** Shown while sample data exists, with a two-step "Remove demo data" so nothing real is deleted by accident. */
const DemoBanner = () => {
  const { API_URL, invoices, UserCustomerData, items, loadAllData } = useContext(Context);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  const has = invoices.some((i) => i.isDemo) || UserCustomerData.some((c) => c.isDemo) || items.some((i) => i.isDemo);
  if (!has) return null;

  const remove = async () => {
    if (!sure) { setSure(true); setTimeout(() => setSure(false), 5000); return; }
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/user/demo`, authHeaders());
      toast.success("Demo data removed. You're ready for your real customers.");
      await loadAllData();
    } catch (err) { toast.error(apiError(err, "Could not remove the demo data")); } finally { setBusy(false); setSure(false); }
  };

  return (
    <div className="dm-banner" role="status">
      <span><i className="fa-solid fa-flask-vial" /> <b>You're looking at demo data.</b> The sample customer, items and invoice are marked “sample”.</span>
      <button type="button" className={sure ? "sure" : ""} onClick={remove} disabled={busy}>
        {busy ? "Removing…" : sure ? "Tap again to confirm" : "Remove demo data"}
      </button>
    </div>
  );
};

export default DemoBanner;
