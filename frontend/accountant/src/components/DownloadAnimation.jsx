import React, { useSyncExternalStore } from "react";
import "./DownloadAnimation.css";
import { getDownloadAnim, subscribeDownloadAnim } from "../utils/downloadAnim";

/** The card that plays while a document downloads. Mounted once in App. */
const DownloadAnimation = () => {
  const s = useSyncExternalStore(subscribeDownloadAnim, getDownloadAnim, getDownloadAnim);
  if (s.phase === "idle") return null;
  const done = s.phase === "done" || s.phase === "leaving";

  return (
    <div className={`dl ${s.phase}`} role="status" aria-live="polite">
      <div className="dl-visual" aria-hidden="true">
        <div className="dl-paper">
          <i className="dl-line l1" /><i className="dl-line l2" /><i className="dl-line l3" /><i className="dl-line l4" />
          <span className="dl-scan" />
        </div>
        <div className="dl-tray" />
        <span className="dl-check"><i className="fa-solid fa-check" /></span>
      </div>
      <div className="dl-text">
        <b>{done ? `Your ${s.kind} is downloaded` : `Preparing your ${s.kind}…`}</b>
        <small>{done ? "Saved to your downloads folder" : s.name || "Making the PDF"}</small>
        {done && s.name && <small className="dl-file">{s.name}</small>}
        <span className="dl-bar"><i /></span>
      </div>
    </div>
  );
};

export default DownloadAnimation;
