import { lazy, Suspense, useContext, useEffect } from 'react'
import './App.css'
import { skipToMain } from './utils/a11y'
const LoginPopUp = lazy(() => import('./components/loginPopup/LoginPopUp'));
import { Routes, Route, Navigate } from 'react-router-dom';
const About = lazy(() => import('./pages/about/About'));
const Billing = lazy(() => import('./pages/billing/Billing'));
const Gst_billing = lazy(() => import('./pages/gst_billing/Gst_billing'));
const Accounting = lazy(() => import('./pages/accounting/Accounting'));
const Resources = lazy(() => import('./pages/resources/Resources'));
import { ToastContainer } from "react-toastify";
import DownloadAnimation from "./components/DownloadAnimation";
import "react-toastify/dist/ReactToastify.css";
const Dashboard = lazy(() => import('./account-pages/dashboard/Dashboard'));
import LandingPage from './landing-page/landingpage/LandingPage';
import { Context } from './context/Context';
const Sale = lazy(() => import('./account-pages/Sales/Sale'));
const Home = lazy(() => import('./account-pages/home/Home'));
const Personal_account = lazy(() => import('./account-pages/setting/Personal_account'));
import PrivateRoute from './routes/PrivateRoute';
import PublicRoute from './routes/PublicRoute';
const Account_navbar = lazy(() => import('./account-pages/account-navbar/Account_navbar'));
const Customer = lazy(() => import('./account-pages/customers/Customer'));
const Item = lazy(() => import('./account-pages/items/Item'));
const Company = lazy(() => import('./account-pages/company/Company'));
const DocumentEditor = lazy(() => import('./account-pages/documents/DocumentEditor'));
const DocumentList = lazy(() => import('./account-pages/documents/DocumentList'));
import { DOCS, DOC_ORDER } from './account-pages/documents/docConfig';
const Expenses = lazy(() => import('./account-pages/expenses/Expenses'));
const Receipts = lazy(() => import('./account-pages/receipts/Receipts'));
const Reports = lazy(() => import('./account-pages/reports/Reports'));
const GstFiling = lazy(() => import('./account-pages/gst/GstFiling'));
const AccountantView = lazy(() => import('./pages/share/AccountantView'));
const SetupGuide = lazy(() => import('./account-pages/components/SetupGuide'));
const DemoDialog = lazy(() => import('./account-pages/components/DemoDialog'));
const SharedDocument = lazy(() => import('./pages/share/SharedDocument'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const PurchaseList = lazy(() => import('./account-pages/purchases/PurchaseList'));
const PurchaseEditor = lazy(() => import('./account-pages/purchases/PurchaseEditor'));
const Recurring = lazy(() => import('./account-pages/recurring/Recurring'));
const Ledger = lazy(() => import('./account-pages/ledger/Ledger'));
const BillingPage = lazy(() => import('./account-pages/billing/Billing'));
const UpgradeModal = lazy(() => import('./account-pages/billing/UpgradeModal'));
const Counter = lazy(() => import('./account-pages/counter/Counter'));
const Insights = lazy(() => import('./account-pages/insights/Insights'));
import './account-pages/account-ui.css';
const Privacy = lazy(() => import('./pages/legal/Privacy'));
const Terms = lazy(() => import('./pages/legal/Terms'));
const Contact = lazy(() => import('./pages/legal/Contact'));
const Guides = lazy(() => import('./pages/guides/Guides'));
const GuideArticle = lazy(() => import('./pages/guides/GuideArticle'));
const Blog = lazy(() => import('./pages/blog/Blog'));
const BlogPost = lazy(() => import('./pages/blog/BlogPost'));
const TopicPage = lazy(() => import('./pages/topics/TopicPage'));
const IdleLogout = lazy(() => import('./components/IdleLogout'));
import { TOPICS } from './content/topics';
import AnnouncementBar from './components/AnnouncementBar';
import { captureRef } from './utils/referral';
const Partner = lazy(() => import('./pages/partner/Partner'));





const App = () => {
  const { showLoginPopUp, setShowLoginPopUp, collapse, API_URL } = useContext(Context)

  // a visitor who came through a partner's link (?ref=CODE) is remembered, so the partner is credited if they sign up
  useEffect(() => { captureRef(API_URL) }, [API_URL])




  return (

    <>
      <a className="skip-link" href="#main" onClick={skipToMain}>Skip to main content</a>
      <ToastContainer />
      <DownloadAnimation />
      <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading"><span /></div>}>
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

        {/* Referral partners: their own sign-in and dashboard (not the customer app) */}
        <Route path="/partner" element={<Partner />} />

        {/* Informational pages: always reachable, also when logged in */}
        <Route path="/privacy-policy" element={<Privacy />} />
        <Route path="/terms-of-service" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/guides" element={<Guides />} />
        <Route path="/guides/:slug" element={<GuideArticle />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />

        {/* Search landing pages (free GST billing software, GST invoice generator, ...) */}
        {TOPICS.map((t) => <Route key={t.slug} path={t.path} element={<TopicPage topic={t} />} />)}

        {/* 🔐 Private Routes */}
        <Route
          path="/503/*"
          element={
            <PrivateRoute>
              <div className={`main-account ${collapse ? "is-collapsed" : ""}`}>
                <Dashboard />
                <UpgradeModal />
                <IdleLogout />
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
                  <Route path='counter' element={<Counter/>}/>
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
      </Suspense>
    </>
  )
}

export default App;
