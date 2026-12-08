import { useEffect, useState } from "react";
import QRCode from "qrcode";

export const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

/** upi://pay link — every UPI app can scan it or open it. */
export const upiLink = ({ upiId, name, amount, note }) => {
  const enc = encodeURIComponent;
  const p = [`pa=${enc(upiId)}`, `pn=${enc(String(name || "").slice(0, 60))}`];
  if (amount > 0) p.push(`am=${(Math.round(amount * 100) / 100).toFixed(2)}`);
  p.push("cu=INR");
  if (note) p.push(`tn=${enc(String(note).slice(0, 60))}`);
  return `upi://pay?${p.join("&")}`;
};

/** A QR code (data URL) for any text; "" until ready or when there is nothing to encode. */
export const useQr = (text, width = 240) => {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    if (!text) { setSrc(""); return undefined; }
    QRCode.toDataURL(text, { margin: 1, width, errorCorrectionLevel: "M" })
      .then((u) => live && setSrc(u))
      .catch(() => live && setSrc(""));
    return () => { live = false; };
  }, [text, width]);
  return src;
};
