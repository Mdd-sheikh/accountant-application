import React, { useContext, useEffect } from "react";
import "../account-ui.css";
import "./Dashboard.css";
import { assests } from "../../assets/assests";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Context } from "../../context/Context";
import { toast } from "react-toastify";
import useRole from "../../utils/useRole";
import PlanChip from "../billing/PlanChip";

const salesLinks = [
    { to: "/503/invoice", create: "/503/invoice/create", label: "Invoices" },
    { to: "/503/quotation", create: "/503/quotation/create", label: "Quotations" },
    { to: "/503/performainvoice", create: "/503/performainvoice/create", label: "Proforma Invoices" },
    { to: "/503/deliverychallan", create: "/503/deliverychallan/create", label: "Delivery Challans" },
    { to: "/503/creditnote", create: "/503/creditnote/create", label: "Credit Notes" },
    { to: "/503/salesreturn", create: "/503/salesreturn/create", label: "Sales Returns" },
    { to: "/503/recurring", label: "Recurring" },
];

import { Lock } from "../components/FeatureGate";
const accountingLinks = [
    { to: "/503/purchases", label: "Purchases", icon: "fa-cart-shopping" },
    { to: "/503/expenses", label: "Expenses", icon: "fa-receipt" },
    { to: "/503/receipts", label: "Receipts", icon: "fa-indian-rupee-sign" },
    { to: "/503/reports", label: "Reports", icon: "fa-chart-pie" },
    { to: "/503/gst", label: "GST filing", icon: "fa-file-shield", gate: "gst" },
    { to: "/503/insights", label: "Insights", icon: "fa-wand-magic-sparkles", gate: "insights" },
];

const soonLinks = [];

const isMobile = () => window.innerWidth <= 900;

const Dashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { canWrite } = useRole();

    const { collapse, setCollapse, salesOpen, setSalesOpen, setInvoices, setUserCustomerData, setItems, setCompanyList, setGetSignature, setUserinformation } = useContext(Context);

    // phones start with the drawer closed and close it after every navigation
    useEffect(() => {
        if (isMobile()) setCollapse(true);
    }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    // keep the Sales group open while one of its pages is active
    useEffect(() => {
        if (salesLinks.some((l) => location.pathname.startsWith(l.to))) setSalesOpen(true);
    }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    const logout = () => {
        localStorage.removeItem("token");
        // clear cached data so the next user never sees it
        setInvoices([]); setUserCustomerData([]); setItems([]); setCompanyList([]); setGetSignature([]); setUserinformation({});
        toast.success("Logged out");
        navigate("/");
    };

    const cls = ({ isActive }) => (isActive ? "menu-item active" : "menu-item");

    return (
        <div className="dashboard">
            {!collapse && <div className="aside-backdrop" onClick={() => setCollapse(true)} />}

            <aside className={`aside ${collapse ? "collapse" : ""}`}>
                {/* BRAND */}
                <div className="sidebar-top">
                    <NavLink to="/503/home" className="sidebar-brand" title="Dashboard">
<<<<<<< HEAD
                        <img src={assests.logo} width="64" height="64" alt="Bookwise" />
=======
                        <img src={assests.logo} alt="Bookwisely" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
                    </NavLink>
                    <button className="collapse-btn" onClick={() => setCollapse(!collapse)} aria-label="Toggle sidebar">
                        <i className="fa-solid fa-angles-left" />
                    </button>
                </div>

                <nav className="aside-nav">
                    <p className="menu-label">Overview</p>
                    <NavLink to="/503/home" end className={cls} title="Dashboard">
                        <i className="fa-solid fa-table-columns" />
                        <span>Dashboard</span>
                    </NavLink>

                    <p className="menu-label">Sales</p>
                    <button
                        type="button"
                        className={`menu-item sales-btn ${salesOpen ? "open" : ""}`}
                        onClick={() => setSalesOpen(!salesOpen)}
                        title="Sales"
                    >
                        <div className="menu-left">
                            <i className="fa-solid fa-bag-shopping" />
                            <span>Sales</span>
                        </div>
                        <i className="fa-solid fa-chevron-down chev" />
                    </button>

                    <div className={`sales-dropdown ${salesOpen && !collapse ? "show" : ""}`}>
                        {salesLinks.map((l) => (
                            <div className="dropdown-row" key={l.to}>
                                <NavLink to={l.to} className={({ isActive }) => (isActive ? "sub-link active" : "sub-link")}>
                                    {l.label}
                                </NavLink>
                                {l.create && canWrite && <NavLink to={l.create} className="plus-btn" title={`New ${l.label.replace(/s$/, "").toLowerCase()}`}>+</NavLink>}
                            </div>
                        ))}
                    </div>

                    <p className="menu-label">Manage</p>
                    <NavLink to="/503/customer" className={cls} title="Parties">
                        <i className="fa-solid fa-users" />
                        <span>Parties</span>
                    </NavLink>
                    <NavLink to="/503/item" className={cls} title="Items">
                        <i className="fa-solid fa-box" />
                        <span>Items</span>
                    </NavLink>
                    <NavLink to="/503/company" className={cls} title="Company">
                        <i className="fa-solid fa-building" />
                        <span>Company</span>
                    </NavLink>

                    <p className="menu-label">Accounting</p>
                    {accountingLinks.map((l) => (
                        <NavLink key={l.to} to={l.to} className={cls} title={l.label}>
                            <i className={`fa-solid ${l.icon}`} />
                            <span>{l.label}</span>
                            {l.gate && <Lock feature={l.gate} />}
                        </NavLink>
                    ))}
                    {soonLinks.map((l) => (
                        <div className="menu-item disabled" key={l.label} title={`${l.label} — coming soon`}>
                            <i className={`fa-solid ${l.icon}`} />
                            <span>{l.label}</span>
                            <em className="soon">Soon</em>
                        </div>
                    ))}

                    <p className="menu-label">Account</p>
                    <NavLink to="/503/billing" className={cls} title="Plan & billing">
                        <i className="fa-solid fa-crown" />
                        <span>Plan &amp; billing</span>
                    </NavLink>
                    <NavLink to="/503/account" className={cls} title="Settings">
                        <i className="fa-solid fa-gear" />
                        <span>Settings</span>
                    </NavLink>
                </nav>

                <PlanChip />

                <div className="logout-container">
                    <button className="logout-btn" onClick={logout} title="Logout">
                        <i className="fa-solid fa-right-from-bracket" />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </div>
    );
};

export default Dashboard;
