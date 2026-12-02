import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Context } from "../context/Context";

const KEY = "bw_announcement_closed";
const read = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };

/**
 * A thin bar for news, offers or planned maintenance, written in the admin dashboard.
 *   mode "site": fixed above the website's navigation (pushes the page down)
 *   mode "app" : a plain strip at the top of the account area
 * Visitors can close it; it comes back when the message changes.
 */
const AnnouncementBar = ({ mode = "site" }) => {
  const { API_URL } = useContext(Context);
  const [a, setA] = useState(null);
  const [closed, setClosed] = useState(read());
  const ref = useRef(null);

  useEffect(() => {
    let alive = true;
    axios.get(`${API_URL}/public/announcement`).then(({ data }) => alive && setA(data.announcement)).catch(() => {});
    return () => { alive = false; };
  }, [API_URL]);

  const visible = !!a?.text && closed !== a.text;

  // make room for the fixed bar on the website
  useEffect(() => {
    if (mode !== "site") return undefined;
    const set = () => document.documentElement.style.setProperty("--ann-h", `${ref.current?.offsetHeight || 0}px`);
    if (visible) {
      document.body.classList.add("has-announce");
      set();
      window.addEventListener("resize", set);
    }
    return () => { document.body.classList.remove("has-announce"); window.removeEventListener("resize", set); };
  }, [mode, visible]);

  if (!visible) return null;
  const close = () => { try { localStorage.setItem(KEY, a.text); } catch { /* it just shows again next time */ } setClosed(a.text); };
  const external = /^https?:\/\//.test(a.link || "");

  return (
    <div ref={ref} className={`bw-announce ${mode}`} role="status">
      <span>{a.text}</span>
      {a.link && (external
        ? <a href={a.link} target="_blank" rel="noopener noreferrer">{a.linkLabel || "Learn more"}</a>
        : <Link to={a.link}>{a.linkLabel || "Learn more"}</Link>)}
      <button type="button" onClick={close} aria-label="Close announcement"><i className="fa-solid fa-xmark" /></button>
    </div>
  );
};

export default AnnouncementBar;
