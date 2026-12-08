import React, { useContext, useEffect, useRef, useState } from "react";
import "./Dashboard.css";
import { assests } from "../../assets/assests";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Context } from "../../context/Context";
import { toast } from "react-toastify";
import useRole from "../../utils/useRole";
import PlanChip from "../billing/PlanChip";
import { Lock } from "../components/FeatureGate";

const salesLinks = [
    { to: "/503/invoice", create: "/503/invoice/create", label: "Invoices" },
    { to: "/503/quotation", create: "/503/quotation/create", label: "Quotations" },
    { to: "/503/performainvoice", create: "/503/performainvoice/create", label: "Proforma Invoices" },
    { to: "/503/deliverychallan", create: "/503/deliverychallan/create", label: "Delivery Challans" },
    { to: "/503/creditnote", create: "/503/creditnote/create", label: "Credit Notes" },
    { to: "/503/salesreturn", create: "/503/salesreturn/create", label: "Sales Returns" },
    { to: "/503/recurring", label: "Recurring" },
];

// Add a tab here and it shows up in the sidebar: groups collapse on their own once the list grows.
const GROUPS = [
    {
        id: "counter", label: "Counter", items: [
            { to: "/503/counter", label: "Counter billing", icon: "fa-cash-register" },
        ],
    },
    {
        id: "manage", label: "Manage", items: [
            { to: "/503/customer", label: "Parties", icon: "fa-users" },
            { to: "/503/item", label: "Items", icon: "fa-box" },
            { to: "/503/company", label: "Company", icon: "fa-building" },
        ],
    },
    {
        id: "accounting", label: "Accounting", items: [
            { to: "/503/purchases", label: "Purchases", icon: "fa-cart-shopping" },
            { to: "/503/expenses", label: "Expenses", icon: "fa-receipt" },
            { to: "/503/receipts", label: "Receipts", icon: "fa-indian-rupee-sign" },
            { to: "/503/reports", label: "Reports", icon: "fa-chart-pie" },
            { to: "/503/gst", label: "GST filing", icon: "fa-file-shield", gate: "gst" },
            { to: "/503/insights", label: "Insights", icon: "fa-wand-magic-sparkles", gate: "insights" },
        ],
    },
    {
        id: "account", label: "Account", items: [
            { to: "/503/billing", label: "Plan & billing", icon: "fa-crown" },
            { to: "/503/account", label: "Settings", icon: "fa-gear" },
        ],
    },
];

const STORE = "ac-nav-closed";
const isMobile = () => window.innerWidth <= 900;
const readClosed = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };

const Dashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { canWrite } = useRole();
    const navRef = useRef(null);
    const touch = useRef(null);
    const [closed, setClosed] = useState(readClosed);          // groups the user folded away

    const { collapse, setCollapse, salesOpen, setSalesOpen, userinformation, setInvoices, setUserCustomerData, setItems, setCompanyList, setGetSignature, setUserinformation } = useContext(Context);

    const name = userinformation?.name || "Account";
    const initial = name.trim().charAt(0).toUpperCase() || "A";

    // phones start with the drawer closed and close it after every navigation
    useEffect(() => {
        if (isMobile()) setCollapse(true);
    }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    // keep the Sales group open while one of its pages is active
    useEffect(() => {
        if (salesLinks.some((l) => location.pathname.startsWith(l.to))) setSalesOpen(true);
    }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    // a folded group opens by itself when you land on one of its pages
    useEffect(() => {
        const g = GROUPS.find((x) => x.items.some((i) => location.pathname.startsWith(i.to)));
        if (g && closed[g.id]) toggleGroup(g.id, false);
    }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    // while the phone drawer is open the page behind it must not scroll, and Escape closes it
    useEffect(() => {
        if (collapse || !isMobile()) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e) => e.key === "Escape" && setCollapse(true);
        document.addEventListener("keydown", onKey);
        return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
    }, [collapse, setCollapse]);

    // bring the current page into view in a long sidebar
    useEffect(() => {
        const t = setTimeout(() => navRef.current?.querySelector(".menu-item.active, .sub-link.active")?.scrollIntoView({ block: "nearest" }), 120);
        return () => clearTimeout(t);
    }, [location.pathname, collapse]);

    const toggleGroup = (id, shut) => setClosed((c) => {
        const next = { ...c, [id]: shut === undefined ? !c[id] : shut };
        try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* optional */ }
        return next;
    });

    const logout = () => {
        localStorage.removeItem("token");
        // clear cached data so the next user never sees it
        setInvoices([]); setUserCustomerData([]); setItems([]); setCompanyList([]); setGetSignature([]); setUserinformation({});
        toast.success("Logged out");
        navigate("/");
    };

    // swipe the drawer to the left to close it
    const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
    const onTouchEnd = (e) => {
        const s = touch.current; touch.current = null;
        if (!s || !isMobile()) return;
        const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
        if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.5) setCollapse(true);
    };

    const rail = collapse && !isMobile();            // the narrow icon-only sidebar on a computer

    const renderItem = (l) => (
        <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "menu-item active" : "menu-item")} data-tip={l.label}>
            <span className="mi-ico"><i className={`fa-solid ${l.icon}`} /></span>
            <span className="mi-label">{l.label}</span>
            {l.gate && <Lock feature={l.gate} />}
        </NavLink>
    );

    const salesActive = salesLinks.some((l) => location.pathname.startsWith(l.to));

    return (
        <div className="dashboard">
            <div className={`aside-backdrop ${collapse ? "" : "show"}`} onClick={() => setCollapse(true)} aria-hidden="true" />

            <aside
                className={`aside ${collapse ? "collapse" : ""}`}
                aria-label="Main menu"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
            >
                {/* BRAND */}
                <div className="sidebar-top">
                    <NavLink to="/503/home" className="sidebar-brand" title="Dashboard">
                        <img src={assests.logo} width="64" height="64" alt="Bookwisely" />
                    </NavLink>
                    <button className="collapse-btn" onClick={() => setCollapse(!collapse)} aria-label={collapse ? "Open the menu" : "Close the menu"}>
                        <i className="fa-solid fa-angles-left" />
                    </button>
                </div>

                {/* phones: who is signed in and a one-tap new invoice */}
                <div className="drawer-user">
                    <span className="du-avatar">{userinformation?.avatar ? <img src={userinformation.avatar} alt="" /> : initial}</span>
                    <span className="du-text"><b>{name}</b><small>{userinformation?.email || "Signed in"}</small></span>
                    {canWrite && (
                        <NavLink to="/503/invoice/create" className="du-new" aria-label="New invoice"><i className="fa-solid fa-plus" /></NavLink>
                    )}
                </div>

                <nav className="aside-nav" ref={navRef}>
                    {renderItem({ to: "/503/home", end: true, label: "Dashboard", icon: "fa-table-columns" })}

                    {/* SALES */}
                    <div className="nav-group">
                        <p className="menu-label static">Sales</p>
                        <button
                            type="button"
                            className={`menu-item sales-btn ${salesOpen ? "open" : ""} ${salesActive ? "has-active" : ""}`}
                            onClick={() => { if (rail) { setCollapse(false); setSalesOpen(true); } else setSalesOpen(!salesOpen); }}
                            aria-expanded={salesOpen && !collapse}
                            data-tip="Sales"
                        >
                            <span className="mi-ico"><i className="fa-solid fa-bag-shopping" /></span>
                            <span className="mi-label">Sales</span>
                            <i className="fa-solid fa-chevron-down chev" />
                        </button>
                        <div className={`collapsible ${salesOpen && !collapse ? "show" : ""}`}>
                            <div className="collapsible-inner">
                                <div className="sales-dropdown">
                                    {salesLinks.map((l) => (
                                        <div className="dropdown-row" key={l.to}>
                                            <NavLink to={l.to} className={({ isActive }) => (isActive ? "sub-link active" : "sub-link")} tabIndex={salesOpen && !collapse ? 0 : -1}>
                                                {l.label}
                                            </NavLink>
                                            {l.create && canWrite && <NavLink to={l.create} className="plus-btn" title={`New ${l.label.replace(/s$/, "").toLowerCase()}`} aria-label={`New ${l.label.replace(/s$/, "").toLowerCase()}`} tabIndex={salesOpen && !collapse ? 0 : -1}>+</NavLink>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* the other groups fold away on their own header */}
                    {GROUPS.map((g) => {
                        const shut = !!closed[g.id] && !collapse;
                        return (
                            <div className="nav-group" key={g.id}>
                                <button type="button" className="menu-label" onClick={() => toggleGroup(g.id)} aria-expanded={!shut} tabIndex={collapse ? -1 : 0}>
                                    <span>{g.label}</span>
                                    <i className={`fa-solid fa-chevron-down ${shut ? "shut" : ""}`} />
                                </button>
                                <div className={`collapsible ${shut ? "" : "show"}`}>
                                    <div className="collapsible-inner">
                                        {g.items.map(renderItem)}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </nav>

                <div className="aside-foot">
                    <PlanChip />
                    <div className="logout-container">
                        <button className="logout-btn" onClick={logout} data-tip="Logout">
                            <i className="fa-solid fa-right-from-bracket" />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>
        </div>
    );
};

export default Dashboard;
