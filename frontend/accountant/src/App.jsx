import { useContext } from 'react'
import './App.css'
import LoginPopUp from './components/loginPopup/LoginPopUp';
import { Routes, Route, Navigate } from 'react-router-dom';
import About from './pages/about/About';
import Billing from './pages/billing/Billing';
import Gst_billing from './pages/gst_billing/Gst_billing';
import Accounting from './pages/accounting/Accounting';
import Resources from './pages/resources/Resources';
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Dashboard from './account-pages/dashboard/Dashboard';
import LandingPage from './landing-page/landingpage/LandingPage';
import { Context } from './context/Context';
import Sale from './account-pages/Sales/Sale';
import Home from './account-pages/home/Home';
import Personal_account from './account-pages/setting/Personal_account';
import PrivateRoute from './routes/PrivateRoute';
import PublicRoute from './routes/PublicRoute';
import Account_navbar from './account-pages/account-navbar/Account_navbar';
import Customer from './account-pages/customers/Customer';
import Item from './account-pages/items/Item';
import Company from './account-pages/company/Company';
import DocumentEditor from './account-pages/documents/DocumentEditor';
import DocumentList from './account-pages/documents/DocumentList';
import { DOCS, DOC_ORDER } from './account-pages/documents/docConfig';
import Expenses from './account-pages/expenses/Expenses';
import Receipts from './account-pages/receipts/Receipts';
import Reports from './account-pages/reports/Reports';
import GstFiling from './account-pages/gst/GstFiling';
import AccountantView from './pages/share/AccountantView';
import SetupGuide from './account-pages/components/SetupGuide';
import DemoDialog from './account-pages/components/DemoDialog';
import SharedDocument from './pages/share/SharedDocument';
import ResetPassword from './pages/auth/ResetPassword';
import PurchaseList from './account-pages/purchases/PurchaseList';
import PurchaseEditor from './account-pages/purchases/PurchaseEditor';
import Recurring from './account-pages/recurring/Recurring';
import Ledger from './account-pages/ledger/Ledger';
import BillingPage from './account-pages/billing/Billing';
import UpgradeModal from './account-pages/billing/UpgradeModal';
import Insights from './account-pages/insights/Insights';
import './account-pages/account-ui.css';
import Privacy from './pages/legal/Privacy';
import Terms from './pages/legal/Terms';
import Contact from './pages/legal/Contact';
import Guides from './pages/guides/Guides';
import GuideArticle from './pages/guides/GuideArticle';
import Blog from './pages/blog/Blog';
import BlogPost from './pages/blog/BlogPost';
import AnnouncementBar from './components/AnnouncementBar';





const App = () => {
  const { showLoginPopUp, setShowLoginPopUp, collapse } = useContext(Context)




  return (

    <>
      <ToastContainer />
      {showLoginPopUp ? <LoginPopUp setShowLoginPopUp={setShowLoginPopUp} /> : <></>}

      <Routes>

        {/* 🌍 Public Routes */}
        <Route element={<PublicRoute />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/gst_billing" element={<Gst_billing />} />
          <Route path="/accounting" element={<Accounting />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/about" element={<About />} />
        </Route>

        {/* Customer-facing share link (no login) */}
        <Route path="/d/:token" element={<SharedDocument />} />
        <Route path="/ca/:token" element={<AccountantView />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Informational pages: always reachable, also when logged in */}
        <Route path="/privacy-policy" element={<Privacy />} />
        <Route path="/terms-of-service" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/guides" element={<Guides />} />
        <Route path="/guides/:slug" element={<GuideArticle />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />

        {/* 🔐 Private Routes */}
        <Route
          path="/503/*"
          element={
            <PrivateRoute>
              <div className={`main-account ${collapse ? "is-collapsed" : ""}`}>
                <Dashboard />
                <UpgradeModal />
                <SetupGuide />
                <DemoDialog />
                <div className="account-main">
                <AnnouncementBar mode="app" />
                <Account_navbar/>
                <div className="account-content">
                <Routes>
                  <Route index element={<Navigate to="home" replace />} />
                  <Route path="invoice" element={<Sale />} />
                  <Route path="home" element={<Home />} />
                  <Route path="account" element={<Personal_account />} />
                  <Route path='customer' element={<Customer/>}/>
                  <Route path='item' element={<Item/>}/>
                  <Route path='company' element={<Company/>}/>
                  <Route path='invoice/create' element={<DocumentEditor key="invoice" type="invoice" />} />
                  {DOC_ORDER.filter((t) => t !== 'invoice').flatMap((t) => {
                    const base = DOCS[t].listPath.replace('/503/', '')
                    return [
                      <Route key={t} path={base} element={<DocumentList key={t} type={t} />} />,
                      <Route key={`${t}-new`} path={`${base}/create`} element={<DocumentEditor key={`${t}-new`} type={t} />} />,
                      <Route key={`${t}-edit`} path={`${base}/edit/:id`} element={<DocumentEditor key={`${t}-edit`} type={t} />} />,
                    ]
                  })}
                  <Route path='purchases' element={<PurchaseList/>}/>
                  <Route path='purchases/create' element={<PurchaseEditor/>}/>
                  <Route path='recurring' element={<Recurring/>}/>
                  <Route path='ledger/:id' element={<Ledger/>}/>
                  <Route path='billing' element={<BillingPage/>}/>
                  <Route path='insights' element={<Insights/>}/>
                  <Route path='expenses' element={<Expenses/>}/>
                  <Route path='receipts' element={<Receipts/>}/>
                  <Route path='reports' element={<Reports/>}/>
                  <Route path='gst' element={<GstFiling/>}/>
                  <Route path='*' element={<Navigate to="/503/home" replace />} />


                </Routes>
                </div>
                </div>
              </div>
            </PrivateRoute>
          }
        />

      </Routes>
    </>
  )
}

export default App;
