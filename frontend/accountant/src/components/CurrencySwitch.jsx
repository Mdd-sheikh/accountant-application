import React, { useContext } from "react";
import { Context } from "../context/Context";
import "./CurrencySwitch.css";

/**
 * Lets a visitor pick rupees or US dollars for the prices on screen.
 * From outside India the server always charges dollars, so there is nothing to pick: a short note is shown instead.
 */
const CurrencySwitch = () => {
  const { currency, setCurrency, currencyLocked, currencyAvailable } = useContext(Context);
  if (!currencyAvailable) return null;

  if (currencyLocked) {
    return <p className="cs-note"><i className="fa-solid fa-globe" /> Prices are in US dollars, paid by international card.</p>;
  }

  return (
    <div className="cs-wrap">
      <div className="cs" role="group" aria-label="Currency">
        <button type="button" className={currency === "INR" ? "on" : ""} aria-pressed={currency === "INR"} onClick={() => setCurrency("INR")}>₹ India (INR)</button>
        <button type="button" className={currency === "USD" ? "on" : ""} aria-pressed={currency === "USD"} onClick={() => setCurrency("USD")}>$ Outside India (USD)</button>
      </div>
      {currency === "USD" && <p className="cs-note"><i className="fa-solid fa-credit-card" /> Dollar prices are paid by international credit or debit card.</p>}
    </div>
  );
};

export default CurrencySwitch;
