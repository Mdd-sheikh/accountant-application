import React, { useContext, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./ResetPassword.css";
import { Context } from "../../context/Context";
import { assests } from "../../assets/assests";

/** Landing page for the link in the "reset your password" email. */
const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { API_URL, setShowLoginPopUp } = useContext(Context);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 10) return setError("Use at least 10 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setBusy(true);
    try {
      await axios.post(`${API_URL}/user/reset`, { token, newPassword: password });
      setDone(true);
      toast.success("Password changed");
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset the password. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rp-page">
      <div className="rp-card">
<<<<<<< HEAD
        <img src={assests.logo} width="64" height="64" alt="Bookwise" />
=======
        <img src={assests.logo} alt="Bookwisely" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
        {done ? (
          <>
            <div className="rp-ok"><i className="fa-solid fa-circle-check" /></div>
            <h1>Password changed</h1>
            <p>You can now sign in with your new password.</p>
            <button className="rp-btn" onClick={() => { setShowLoginPopUp(true); navigate("/"); }}>Go to sign in</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <h1>Choose a new password</h1>
            <p>Use at least 10 characters. This link works once and expires one hour after it was sent.</p>
            <label htmlFor="np">New password</label>
            <input id="np" type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
            <label htmlFor="cp">Confirm password</label>
            <input id="cp" type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <label className="rp-show"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
            {error && <div className="rp-error" role="alert">{error}</div>}
            <button className="rp-btn" disabled={busy || !password}>{busy ? "Saving…" : "Change password"}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
