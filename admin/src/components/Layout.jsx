import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth";
import { initials } from "../format";
import { SITE_URL } from "../config";

const GROUPS = [
  { label: "Dashboard", items: [
    { to: "/", label: "Overview", icon: "fa-gauge-high", end: true },
    { to: "/revenue", label: "Revenue", icon: "fa-indian-rupee-sign" },
    { to: "/usage", label: "Usage & growth", icon: "fa-chart-line" },
  ] },
  { label: "People", items: [
    { to: "/users", label: "Users", icon: "fa-users" },
    { to: "/subscriptions", label: "Subscriptions", icon: "fa-crown" },
    { to: "/activity", label: "Activity feed", icon: "fa-clock-rotate-left" },
    { to: "/winback", label: "Win-back emails", icon: "fa-envelope-open-text" },
    { to: "/partners", label: "Partners", icon: "fa-handshake" },
  ] },
  { label: "Website", items: [
    { to: "/blog", label: "Blog", icon: "fa-pen-nib" },
    { to: "/announcement", label: "Announcement bar", icon: "fa-bullhorn" },
  ] },
  { label: "Control", items: [
    { to: "/plans", label: "Plans & features", icon: "fa-sliders" },
    { to: "/coupons", label: "Coupons", icon: "fa-ticket" },
    { to: "/system", label: "System health", icon: "fa-heart-pulse" },
    { to: "/audit", label: "Audit log", icon: "fa-list-check" },
  ] },
];
const TITLES = Object.fromEntries(GROUPS.flatMap((g) => g.items.map((i) => [i.to, i.label])));

const titleFor = (path) => {
  if (path.startsWith("/blog/")) return "Write article";
  return TITLES[path] || TITLES[`/${path.split("/")[1]}`] || "Admin";
};

const Layout = () => {
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="shell">
      <aside className={`side ${open ? "open" : ""}`} aria-label="Admin menu">
        <div className="side-top">
          <img src="/bookwise-logo.svg" alt="" />
          <div><b>Bookwise</b><small>Super admin</small></div>
        </div>
        <nav className="nav">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="nav-label">{g.label}</p>
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? "active" : "")}>
                  <i className={`fa-solid ${i.icon}`} /> <span>{i.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <a className="btn" style={{ width: "100%" }} href={SITE_URL} target="_blank" rel="noopener noreferrer"><i className="fa-solid fa-up-right-from-square" /> View website</a>
        </div>
      </aside>
      <div className={`scrim ${open ? "on" : ""}`} onClick={() => setOpen(false)} />

      <div className="main">
        <header className="top">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><i className="fa-solid fa-bars" /></button>
          <h1>{titleFor(pathname)}</h1>
          <div className="who"><span>{email}</span><div className="avatar">{initials(email.split("@")[0])}</div></div>
          <button className="btn btn-sm" onClick={signOut}><i className="fa-solid fa-right-from-bracket" /> <span className="hide-sm">Sign out</span></button>
        </header>
        <main className="page"><Outlet /></main>
      </div>
    </div>
  );
};

export default Layout;
