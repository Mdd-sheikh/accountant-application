import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import { errorText } from "../api";

const Login = () => {
  const { email: signedIn, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (signedIn) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await signIn(email, password); }
    catch (err) { setError(errorText(err, "Could not sign in. Please try again.")); } finally { setBusy(false); }
  };

  return (
    <div className="login">
      <form className="card login-card" onSubmit={submit}>
        <div>
          <img src="/bookwise-logo.svg" alt="Bookwisely" />
          <h1 style={{ marginTop: 14 }}>Super admin</h1>
          <p className="muted" style={{ marginTop: 4 }}>Sign in to manage users, plans, revenue and the blog.</p>
        </div>
        {error && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation" /><div>{error}</div></div>}
        <div className="field"><label htmlFor="ad-email">Email</label><input id="ad-email" className="input" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="ad-pass">Password</label>
          <div style={{ position: "relative" }}>
            <input id="ad-pass" className="input" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingRight: 48 }} />
            <button type="button" className="icon-btn" style={{ position: "absolute", right: 2, top: 1, border: 0, background: "none" }} onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}><i className={`fa-solid ${show ? "fa-eye-slash" : "fa-eye"}`} /></button>
          </div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ minHeight: 48 }}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="small muted">This area is separate from customer accounts. Sign-ins are logged.</p>
      </form>
    </div>
  );
};

export default Login;
