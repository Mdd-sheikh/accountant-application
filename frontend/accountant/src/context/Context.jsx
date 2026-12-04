import axios from "axios";
import { toast } from "react-toastify";
import { createContext, useState, useEffect, useMemo } from "react";
import { emitUpgrade, FALLBACK_PLANS, isPlanError, onUpgrade } from "../utils/planBus";



export const Context = createContext(null);




const ContextProvider = ({ children }) => {

    // signature data send to backend for create a invoice 
    const [signatureMainData, setsignatureMainData] = useState(null)

    // company data send to backend for make invoice
    const [companyMainData, setcompnayMainData] = useState(null)

    // for create a invoice
    const [customerData, setCustomerData] = useState(null)

    const [itemData, setItemData] = useState(null)

    const [invoiceDate, setInvoiceDate] = useState({
        date: new Date().toISOString().split("T")[0]
    })

    const [placeOfSupply, setplaceOfSupply] = useState("24 - Gujarat");

    // for sidebar open and close
    const [IssidebarOpen, setIsSidebarOpen] = useState(true);
    //------------------------------------------------------

    // for mobile -----------------------------------
    const [IsMobile, setIsMobile] = useState(false);
    //------------------------------------------

    // for api Url------------------------------------
    const API_URL = (import.meta.env.VITE_API_URL || "https://accountant-application-4-ucz4.onrender.com/api").replace(/\/$/, "");
    //---------------------------------------

    // for login popup sate -------------------------------------------
    const [showLoginPopUp, setShowLoginPopUp] = useState(false);
    //-----------------------------------------------------------------

    const [collapse, setCollapse] = useState(false);
    const [salesOpen, setSalesOpen] = useState(false);



    // for navbaar sticky----------------------------------------------------
    const mobile_nav_oof = () => {
        const navbar = document.getElementById("navbar")
        if (window.scrollY > 330) {
            navbar.classList.add("nav-active")
        }
        else {
            navbar.classList.remove("nav-active")
        }
    }
    useEffect(() => {

        //calling getuserdata_handler function
        window.addEventListener("scroll", mobile_nav_oof)

        return () => removeEventListener("scroll", mobile_nav_oof)



    }, [])


    // all get function

   

    const [invoices, setInvoices] = useState([]);
    const [UserCustomerData, setUserCustomerData] = useState([]);
    const [GetSignature, setGetSignature] = useState([]);
    const [companyList, setCompanyList] = useState([]);
    const [items, setItems] = useState([]);
    const [userinformation, setUserinformation] = useState({});
    const [animation, setanimation] = useState(false);

    // ---- plans & upgrade popup ----
    const [planLoaded, setPlanLoaded] = useState(false);     // has the plan lookup finished (even if it failed)?
    const [planInfo, setPlanInfo] = useState(null);          // this account's plan + usage (null = not available)
    const [rawPlans, setPlans] = useState(FALLBACK_PLANS);       // every plan with both its rupee and its dollar price

    // ---- currency: rupees in India, US dollars everywhere else ----
    // The server says which country a visitor is in when it can. From outside India the price is always in dollars.
    // Otherwise the visitor picks (rupees until they choose), and the choice is remembered.
    const [country, setCountry] = useState(null);
    const [picked, setPicked] = useState(() => { try { return localStorage.getItem("bw_currency") === "USD" ? "USD" : "INR"; } catch { return "INR"; } });
    const currencyAvailable = rawPlans.every((p) => p.key === "free" || p.priceUsd);      // an older server has no dollar prices
    const currencyLocked = currencyAvailable && !!country && country !== "IN";
    const currency = currencyAvailable && (currencyLocked || picked === "USD") ? "USD" : "INR";
    const setCurrency = (c) => { setPicked(c); try { localStorage.setItem("bw_currency", c); } catch { /* private mode */ } };
    // screens read `plans` and always get the price in the chosen currency
    const plans = useMemo(() => rawPlans.map((p) => (currency === "USD" && p.priceUsd ? { ...p, price: p.priceUsd } : p)), [rawPlans, currency]);
    const [upgrade, setUpgrade] = useState({ open: false, data: null });
    const openUpgrade = (data = {}) => setUpgrade({ open: true, data });
    const closeUpgrade = () => setUpgrade({ open: false, data: null });

    // any "plan limit reached" answer (HTTP 402) from the server opens the popup, wherever it came from
    useEffect(() => {
        const id = axios.interceptors.response.use(
            (r) => r,
            (err) => {
                if (isPlanError(err)) emitUpgrade(err.response.data);
                // the sign-in is no longer valid (it ran out, or it was signed out from another device): start again, with a reason
                if (err.response?.status === 401 && err.response?.data?.code === "AUTH" && localStorage.getItem("token")) {
                    const said = String(err.response.data.message || "");
                    localStorage.removeItem("token");
                    try { sessionStorage.setItem("bw_notice", /signed out/i.test(said) ? said : "Your session ended. Please sign in again."); } catch { /* ignore */ }
                    window.location.href = "/";
                }
                return Promise.reject(err);
            }
        );
        const off = onUpgrade((data) => setUpgrade({ open: true, data }));
        return () => { axios.interceptors.response.eject(id); off(); };
    }, []);

    // show why we were sent back to the start (set when a sign-in stopped working)
    useEffect(() => {
        try {
            const notice = sessionStorage.getItem("bw_notice");
            if (notice) { sessionStorage.removeItem("bw_notice"); toast.info(notice, { autoClose: 9000 }); }
        } catch { /* ignore */ }
    }, []);

    // prices and limits come from the server so they are changed in one place
    useEffect(() => {
        axios.get(`${API_URL}/billing/plans`)
            .then((r) => { if (Array.isArray(r.data?.plans)) setPlans(r.data.plans); setCountry(r.data?.country || null); })
            .catch(() => { /* older server: keep the built-in copy */ });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    

    // ✅ LOAD ALL DATA
    const loadAllData = async () => {
        try {
            const token = localStorage.getItem("token");

            if (!token) {
                console.log("No token found");
                return;
            }

            setanimation(true); // ✅ start loading

            const authConfig = {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            };

            const results = await Promise.allSettled([
                axios.get(`${API_URL}/customer/get`, authConfig),
                axios.get(`${API_URL}/items/get/item`, authConfig),
                axios.get(`${API_URL}/invoice/getinvoice`, authConfig),
                axios.get(`${API_URL}/company/get`, authConfig),
                axios.get(`${API_URL}/customer/signature/get`, authConfig),
                axios.get(`${API_URL}/user/profile`, authConfig),
                axios.get(`${API_URL}/billing/status`, authConfig)
            ]);

            const [customerRes, itemRes, invoiceRes, companyRes, signatureRes, userres, planRes] =
                results.map((r) => (r.status === "fulfilled" ? r.value : null));

            // an expired / invalid token: send the user back to login
            if (results.some((r) => r.status === "rejected" && r.reason?.response?.status === 401)) {
                localStorage.removeItem("token");
                window.location.href = "/";
                return;
            }

            // ✅ SAFE DATA SETTING (only touch what actually loaded)
            if (invoiceRes) setInvoices(invoiceRes.data?.Invoices || []);
            if (customerRes) setUserCustomerData(customerRes.data?.customers || []);
            if (itemRes) setItems(itemRes.data?.items || []);
            if (companyRes) setCompanyList(companyRes.data?.companydata || []);
            if (signatureRes) setGetSignature(signatureRes.data?.data || []);
            if (userres) setUserinformation(userres.data?.data || {});
            if (planRes) setPlanInfo(planRes.data);
            setPlanLoaded(true);

        } catch (error) {
            console.log("LOAD ALL DATA ERROR 👉", error.response?.data || error.message);
        } finally {
            setanimation(false); // ✅ stop loading
        }
    };

    // ✅ AUTO LOAD WHEN TOKEN EXISTS
    useEffect(() => {
        const token = localStorage.getItem("token");

        if (token) {
            loadAllData();
        }
    }, []);







    const value = {
        IsMobile,
        setIsMobile,
        API_URL,
        showLoginPopUp,
        setShowLoginPopUp,
        IssidebarOpen,
        setIsSidebarOpen,
        collapse,
        setCollapse,
        salesOpen,
        setSalesOpen,
        UserCustomerData,
        setUserCustomerData,
        customerData,
        setCustomerData,
        itemData,
        setItemData,
        companyMainData,
        setcompnayMainData,
        signatureMainData,
        setsignatureMainData,
        invoiceDate, setInvoiceDate,
        placeOfSupply, setplaceOfSupply,
        invoices, setInvoices,
        GetSignature, setGetSignature,
        companyList, setCompanyList,
        items, setItems,
        animation, setanimation,
        userinformation, setUserinformation,
        loadAllData,
        planInfo, planLoaded, plans, rawPlans, upgrade, openUpgrade, closeUpgrade,
        currency, setCurrency, currencyLocked, currencyAvailable

    }



    return <Context.Provider value={value}>
        {children}
    </Context.Provider>
}

export default ContextProvider;