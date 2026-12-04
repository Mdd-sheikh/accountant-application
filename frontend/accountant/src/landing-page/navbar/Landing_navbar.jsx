import React, { useContext, useEffect, useState } from "react";
import "./Landing_navbar.css";
import { NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { assests } from "../../assets/assests";
import AnnouncementBar from "../../components/AnnouncementBar";
import { Context } from "../../context/Context";

const links = [
  { to: "/gst_billing", label: "Features" },
  { to: "/accounting", label: "How it Works" },
  { to: "/billing", label: "Pricing" },
  { to: "/resources", label: "Integrations" },
  { to: "/guides", label: "Guides" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
];

const Landing_navbar = ({ setShowLoginPopUp }) => {
  const navigate = useNavigate();
  const { IsMobile, setIsMobile } = useContext(Context);

  const [scrolled, setScrolled] = useState(false);
  const isLoggedIn = !!localStorage.getItem("token");

  useEffect(() => {
    const scrollHandler = () => setScrolled(window.scrollY > 20);
    scrollHandler();
    window.addEventListener("scroll", scrollHandler, { passive: true });
    return () => window.removeEventListener("scroll", scrollHandler);
  }, []);

  // Lock page scroll while the mobile menu is open, and close it when the
  // viewport grows back to desktop width.
  useEffect(() => {
    document.body.style.overflow = IsMobile ? "hidden" : "";
    const onResize = () => {
      if (window.innerWidth > 992) setIsMobile(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [IsMobile]);

  // Make sure the menu never stays open after leaving this page.
  useEffect(() => () => setIsMobile(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const openLogin = () => {
    setIsMobile(false);
    setShowLoginPopUp(true);
  };

  return (
    <>
      <AnnouncementBar mode="site" />
      {/* NAVBAR */}
      <motion.nav
        className={`nav ${scrolled ? "nav-scroll" : ""}`}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <NavLink to="/" className="nav-logo" onClick={() => setIsMobile(false)}>
<<<<<<< HEAD
          <img src={assests.logo} width="64" height="64" alt="Bookwise" />
=======
          <img src={assests.logo} alt="Bookwisely" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
        </NavLink>

        {/* DESKTOP MENU */}
        <ul className="desktop-links">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to}><li>{l.label}</li></NavLink>
          ))}
        </ul>

        {/* RIGHT */}
        <div className="nav-right">
          {isLoggedIn ? (
            <div className="account" tabIndex={0}>
              <i className="fa-solid fa-circle-user"></i>

              <div className="account-hover">
                <button onClick={() => navigate("/503/account")}>Profile</button>
                <button onClick={() => navigate("/503/home")}>Dashboard</button>
                <button onClick={handleLogout}>Logout</button>
              </div>
            </div>
          ) : (
            <>
              <button className="button btn-ghost-nav" onClick={openLogin}>
                Sign In
              </button>

              <button className="btn btn-primary" onClick={openLogin}>
                Get Started Free
              </button>
            </>
          )}

          {/* MOBILE BUTTON */}
          <button
            type="button"
            className="menu-btn"
            aria-label={IsMobile ? "Close menu" : "Open menu"}
            aria-expanded={IsMobile}
            onClick={() => setIsMobile(!IsMobile)}
          >
            <i className={IsMobile ? "fa-solid fa-xmark" : "fa-solid fa-bars"}></i>
          </button>
        </div>
      </motion.nav>

      {/* MOBILE MENU */}
      <AnimatePresence>
        {IsMobile && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            {links.map((l, i) => (
              <motion.div
                key={l.to}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 + i * 0.05 }}
              >
                <NavLink to={l.to} onClick={() => setIsMobile(false)}>
                  <p>{l.label}</p>
                </NavLink>
              </motion.div>
            ))}

            {!isLoggedIn && (
              <motion.div
                className="mobile-menu-actions"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
              >
                <button className="btn-ghost-nav" onClick={openLogin}>Sign In</button>
                <button className="btn-primary" onClick={openLogin}>Get Started Free</button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Landing_navbar;
