import React, { useContext, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Context } from '../../context/Context'
import useRole from '../../utils/useRole'
import CommandPalette from '../components/CommandPalette'
import Notifications from '../components/Notifications'
import AskBooks from '../components/AskBooks'
import { Lock } from '../components/FeatureGate'
import useFeature from '../../utils/useFeature'
import { OPEN_DEMO_EVENT, OPEN_GUIDE_EVENT } from '../../utils/guideEvents'

const titles = [
    ['/503/billing', 'Plan & billing'],
    ['/503/insights', 'Insights'],
    ['/503/ledger', 'Customer ledger'],
    ['/503/purchases/create', 'New Purchase'],
    ['/503/purchases', 'Purchases'],
    ['/503/recurring', 'Recurring invoices'],
    ['/503/invoice/create', 'New Invoice'],
    ['/503/quotation/create', 'New Quotation'],
    ['/503/performainvoice/create', 'New Proforma Invoice'],
    ['/503/deliverychallan/create', 'New Delivery Challan'],
    ['/503/creditnote/create', 'New Credit Note'],
    ['/503/salesreturn/create', 'New Sales Return'],
    ['/503/expenses', 'Expenses'],
    ['/503/receipts', 'Receipts'],
    ['/503/reports', 'Reports'],
    ['/503/gst', 'GST filing'],
    ['/503/invoice', 'Invoices'],
    ['/503/home', 'Dashboard'],
    ['/503/customer', 'Parties'],
    ['/503/item', 'Items'],
    ['/503/company', 'Company'],
    ['/503/account', 'Settings'],
    ['/503/quotation', 'Quotations'],
    ['/503/performainvoice', 'Proforma Invoice'],
    ['/503/deliverychallan', 'Delivery Challan'],
    ['/503/creditnote', 'Credit Note'],
    ['/503/salesreturn', 'Sales Return'],
]

const Account_navbar = () => {
    const { collapse, setCollapse, userinformation, setInvoices, setUserCustomerData, setItems, setCompanyList, setGetSignature, setUserinformation } = useContext(Context)
    const { pathname } = useLocation()
    const { canWrite, role } = useRole()
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const [searching, setSearching] = useState(false)
    const [asking, setAsking] = useState(false)
    const askLock = useFeature('ask')
    const box = useRef(null)

    const title = pathname.includes('/edit/') ? 'Edit document' : (titles.find(([p]) => pathname.startsWith(p)) || [null, 'Bookwisely'])[1]
    const name = userinformation?.name || 'Account'
    const initial = name.trim().charAt(0).toUpperCase() || 'A'

    useEffect(() => { setOpen(false); setSearching(false) }, [pathname])

    // Ctrl / Cmd + K opens quick search from anywhere
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching((s) => !s) }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    useEffect(() => {
        const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
        document.addEventListener('mousedown', close)
        return () => document.removeEventListener('mousedown', close)
    }, [])

    const logout = () => {
        localStorage.removeItem('token')
        setInvoices([]); setUserCustomerData([]); setItems([]); setCompanyList([]); setGetSignature([]); setUserinformation({})
        toast.success('Logged out')
        navigate('/')
    }

    return (
        <header className="ac-topbar">
            <button className="ac-menu-btn" onClick={() => setCollapse(!collapse)} aria-label="Toggle menu">
                <i className="fa-solid fa-bars" />
            </button>

            <h1 className="ac-topbar-title">{title}</h1>

            <button className="ac-search-btn" onClick={() => setSearching(true)} aria-label="Search (Ctrl K)">
                <i className="fa-solid fa-magnifying-glass" /> <span>Search</span> <kbd>Ctrl K</kbd>
            </button>

            <button className="ac-ask-btn" onClick={() => (askLock.locked ? askLock.unlock() : setAsking(true))} aria-label="Ask your books" title={askLock.locked ? 'Ask your books (Premium)' : 'Ask your books a question'}>
                <i className="fa-solid fa-wand-magic-sparkles" /> <span>Ask</span><Lock feature="ask" />
            </button>

            <Notifications />

            {canWrite && (
                <NavLink to="/503/invoice/create" className="ac-btn ac-btn-primary ac-btn-sm">
                    <i className="fa-solid fa-plus" /> <span>New Invoice</span>
                </NavLink>
            )}

            <div className="ac-user" ref={box}>
                <button className="ac-user-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
                    <span className="ac-avatar">{userinformation?.avatar ? <img src={userinformation.avatar} alt="" /> : initial}</span>
                    <span className="ac-user-name">{name}</span>
                </button>
                {open && (
                    <div className="ac-user-menu">
                        <div className="ac-user-email">{userinformation?.email || 'Signed in'}{role !== 'owner' && <><br />Role: {role}</>}</div>
                        {role === 'owner' && <button onClick={() => { setOpen(false); window.dispatchEvent(new Event(OPEN_GUIDE_EVENT)) }}><i className="fa-solid fa-rocket" /> Setup guide</button>}
                        {role === 'owner' && <button onClick={() => { setOpen(false); window.dispatchEvent(new Event(OPEN_DEMO_EVENT)) }}><i className="fa-solid fa-flask-vial" /> Try demo data</button>}
                        <NavLink to="/503/account"><i className="fa-solid fa-gear" /> Settings</NavLink>
                        <NavLink to="/503/company"><i className="fa-solid fa-building" /> Company</NavLink>
                        <button className="danger" onClick={logout}><i className="fa-solid fa-right-from-bracket" /> Logout</button>
                    </div>
                )}
            </div>
            <AskBooks open={asking} onClose={() => setAsking(false)} />
            <CommandPalette open={searching} onClose={() => setSearching(false)} />
        </header>
    )
}

export default Account_navbar;
