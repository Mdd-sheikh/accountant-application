import React, { useState, useContext, useEffect, useRef } from 'react';
import './LoginPopUp.css';
import axios from 'axios';
import { Context } from '../../context/Context';
import { toast } from 'react-toastify';
import { useNavigate, Link } from 'react-router-dom';
import { assests } from '../../assets/assests';

/* The Bookwisely mascot: waves hello, blinks, and nods (same cartoon as the home page story). */
const Mascot = ({ talking }) => (
    <svg className="bw-mascot" viewBox="0 20 240 270" aria-hidden="true">
        <g className="bw-m-arm" style={{ transformOrigin: '166px 178px' }}>
            <path d="M166 178 Q 204 196 206 238" stroke="#485EB0" strokeWidth="26" strokeLinecap="round" fill="none" />
            <circle cx="206" cy="246" r="15" fill="rgba(72,94,176,0.22)" />
        </g>
        <rect x="68" y="146" width="104" height="150" rx="38" fill="#485EB0" />
        <path d="M104 146 L120 172 L136 146 Z" fill="#ffffff" />
        <rect x="106" y="120" width="28" height="34" rx="12" fill="rgba(72,94,176,0.22)" />
        <path d="M80 182 Q 58 214 64 262" stroke="#485EB0" strokeWidth="26" strokeLinecap="round" fill="none" />
        <circle cx="64" cy="268" r="14" fill="rgba(72,94,176,0.22)" />
        <g className="bw-m-head">
            <circle cx="120" cy="86" r="52" fill="rgba(72,94,176,0.22)" />
            <ellipse cx="70" cy="92" rx="8" ry="12" fill="rgba(72,94,176,0.22)" />
            <ellipse cx="170" cy="92" rx="8" ry="12" fill="rgba(72,94,176,0.22)" />
            <path d="M66 82 Q 66 30 120 30 Q 176 30 174 82 Q 160 56 120 56 Q 80 56 66 82 Z" fill="#485EB0" />
            <g className="bw-m-eyes">
                <circle cx="100" cy="90" r="6" fill="#485EB0" /><circle cx="140" cy="90" r="6" fill="#485EB0" />
                <circle cx="102" cy="88" r="2" fill="#ffffff" /><circle cx="142" cy="88" r="2" fill="#ffffff" />
            </g>
            <circle cx="88" cy="108" r="8" fill="rgba(72,94,176,0.22)" opacity=".55" /><circle cx="152" cy="108" r="8" fill="rgba(72,94,176,0.22)" opacity=".55" />
            {talking
                ? <ellipse className="bw-m-mouth" cx="120" cy="112" rx="11" ry="9" fill="#485EB0" />
                : <path d="M96 104 Q 120 138 144 104 Z" fill="#485EB0" stroke="#485EB0" strokeWidth="3" strokeLinejoin="round" />}
        </g>
    </svg>
);

const LoginPopUp = ({ setShowLoginPopUp }) => {
    const navigate = useNavigate();
    const { API_URL, loadAllData } = useContext(Context);

    const [loading, setLoading] = useState(false);
    const [isLogin, setIsLogin] = useState(true);
    const [forgot, setForgot] = useState(false);
    const [showPass, setShowPass] = useState(false);
    const [note, setNote] = useState({ type: '', text: '' });     // type: "error" | "success"


    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        companyName: '',
        gstNumber: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const close = () => { if (!loading) setShowLoginPopUp(false); };

    // Esc closes the popup, and the page behind it does not scroll while it is open.
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !loading) setShowLoginPopUp(false); };
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [loading, setShowLoginPopUp]);

    const switchMode = (login) => {
        setIsLogin(login);
        setForgot(false);
        setNote({ type: '', text: '' });
        setShowPass(false);
    };

    // the same after-login steps for email and Google
    const finishLogin = (data, fallbackMessage) => {
        toast.success(data?.message || 'Success');
        setNote({ type: 'success', text: data?.message || fallbackMessage });
        if (data?.token) localStorage.setItem('token', data.token);

        setTimeout(() => {
            setShowLoginPopUp(false);
            navigate('/503/home');
        }, 1000);
        loadAllData();
    };

    const fail = (error, fallback) => {
        const msg = error.response?.data?.message || fallback;
        toast.error(msg);
        setNote({ type: 'error', text: msg });
        return msg;
    };

    // ask the server to email a reset link
    const handleForgot = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await axios.post(`${API_URL}/user/forgot`, { email: formData.email, baseUrl: window.location.origin });
            toast.success(data.message);
            setNote({ type: 'success', text: data.message });
        } catch (error) {
            fail(error, 'Could not send the reset email. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const endpoint = isLogin ? `${API_URL}/user/login` : `${API_URL}/user/register`;
            const { data } = await axios.post(endpoint, formData);
            finishLogin(data, isLogin ? 'Logged in successfully!' : 'Registered successfully!');
        } catch (error) {
            fail(error, 'Something went wrong!');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // ── Continue with Google ──
    // The client id is public. It comes from VITE_GOOGLE_CLIENT_ID, or from the server if the server has it.
    const [googleClient, setGoogleClient] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
    const googleBox = useRef(null);
    const googleHandler = useRef(null);

    useEffect(() => {
        let alive = true;
        axios.get(`${API_URL}/user/google/config`)
            .then(({ data }) => { if (alive && data?.enabled && data.clientId) setGoogleClient(data.clientId); })
            .catch(() => { /* no Google button if the server can't be asked */ });
        return () => { alive = false; };
    }, [API_URL]);

    // Google calls this with a signed ID token; the server checks it and signs the person in
    googleHandler.current = async (response) => {
        if (!response?.credential) return;
        setLoading(true);
        setNote({ type: '', text: '' });
        try {
            const { data } = await axios.post(`${API_URL}/user/google`, { credential: response.credential });
            finishLogin(data, 'Logged in successfully!');
        } catch (error) {
            // 404 = the server this app is connected to doesn't have Google sign-in yet
            fail(error.response?.status === 404
                ? { response: { data: { message: 'Google sign-in is not live on this server yet. Please update the backend, or use email for now.' } } }
                : error,
            'We could not sign you in with Google. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!googleClient || forgot) return undefined;
        let cancelled = false;

        const draw = () => {
            const box = googleBox.current;
            if (cancelled || !box || !window.google?.accounts?.id) return;
            window.google.accounts.id.initialize({ client_id: googleClient, callback: (r) => googleHandler.current?.(r) });
            box.innerHTML = '';
            window.google.accounts.id.renderButton(box, {
                type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left',
                width: Math.min(400, Math.max(200, box.offsetWidth || 320)),
            });
        };

        if (window.google?.accounts?.id) {
            draw();
        } else {
            let s = document.getElementById('google-gsi');
            if (!s) {
                s = document.createElement('script');
                s.id = 'google-gsi';
                s.src = 'https://accounts.google.com/gsi/client';
                s.async = true;
                s.defer = true;
                document.head.appendChild(s);
            }
            s.addEventListener('load', draw);
            return () => { cancelled = true; s.removeEventListener('load', draw); };
        }
        return () => { cancelled = true; };
    }, [googleClient, forgot]);

    const title = forgot ? 'Reset your password' : isLogin ? 'Welcome back' : 'Create your account';
    const sub = forgot
        ? "Enter your email and we'll send you a link to set a new password."
        : isLogin ? 'Sign in to pick up where you left off.' : 'Free to start. Your first invoice takes about a minute.';
    const submitLabel = forgot ? 'Send reset link' : isLogin ? 'Sign in' : 'Create my account';
    const hello = forgot
        ? "No worries, it happens. We'll email you a link."
        : isLogin ? 'Welcome back! Your invoices are waiting.' : "Hi! Let's make your first invoice, even by voice.";

    return (
        <div className="bw-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
            <div className="bw-container" role="dialog" aria-modal="true" aria-labelledby="bw-title">

                {/* ── Left: the mascot ── */}
                <aside className="bw-left">
                    <div className="bw-grid" aria-hidden="true" />
                    <div className="bw-brand">
<<<<<<< HEAD
                        <img src={assests.logo} width="64" height="64" alt="Bookwise" className="bw-logo" />
=======
                        <img src={assests.logo} alt="Bookwisely" className="bw-logo" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
                    </div>

                    <div className="bw-stage" aria-hidden="true">
                        <div className="bw-bubble" key={`${isLogin}-${forgot}`}>{hello}</div>
                        <Mascot talking={false} />
                        <span className="bw-chip bw-chip-1"><i className="fa-solid fa-circle-check" /> Invoice paid · ₹7,080</span>
                        <span className="bw-chip bw-chip-2"><i className="fa-solid fa-microphone" /> Invoice by voice</span>
                        <span className="bw-chip bw-chip-3"><i className="fa-solid fa-shield-halved" /> GST ready</span>
                        <i className="bw-spark s1 fa-solid fa-star" /><i className="bw-spark s2 fa-solid fa-star" />
                    </div>

                    <p className="bw-left-foot">GST invoicing for Indian businesses.<br />Message, photo or voice: your invoice, done.</p>
                </aside>

                {/* ── Right: the form ── */}
                <div className="bw-right">
                    {!loading && (
                        <button type="button" className="bw-close" onClick={close} aria-label="Close">
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                        </button>
                    )}

                    {!forgot && (
                        <div className="bw-seg" role="tablist" aria-label="Sign in or create an account">
                            <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? 'on' : ''} onClick={() => switchMode(true)}>Sign in</button>
                            <button type="button" role="tab" aria-selected={!isLogin} className={!isLogin ? 'on' : ''} onClick={() => switchMode(false)}>Create account</button>
                            <span className={`bw-seg-pill ${isLogin ? '' : 'right'}`} aria-hidden="true" />
                        </div>
                    )}

                    <div className="bw-form-header">
                        <h3 className="bw-form-title" id="bw-title">{title}</h3>
                        <p className="bw-form-sub">{sub}</p>
                    </div>

                    {googleClient && !forgot && (
                        <>
                            <div className={`bw-google ${loading ? 'busy' : ''}`} ref={googleBox} />
                            <div className="bw-or"><span>or continue with</span></div>
                        </>
                    )}


                    {note.text && (
                        <p className={`bw-note bw-note--${note.type}`} role={note.type === 'error' ? 'alert' : 'status'}>
                            <i className={`fa-solid ${note.type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}`} /> {note.text}
                        </p>
                    )}

                    {/* ───────── email + password ───────── */}
                    <form onSubmit={forgot ? handleForgot : handleSubmit} className="bw-form">

                        {!forgot && !isLogin && (
                            <div className="bw-field">
                                <label className="bw-label" htmlFor="bw-name">Full name</label>
                                <div className="bw-input-wrap">
                                    <i className="fa-regular fa-user bw-icon" />
                                    <input id="bw-name" type="text" name="name" value={formData.name} placeholder="Your name"
                                        autoComplete="name" onChange={handleChange} className="bw-input" required />
                                </div>
                            </div>
                        )}

                        <div className="bw-field">
                            <label className="bw-label" htmlFor="bw-email">Email address</label>
                            <div className="bw-input-wrap">
                                <i className="fa-regular fa-envelope bw-icon" />
                                <input id="bw-email" type="email" name="email" value={formData.email} placeholder="you@company.com"
                                    autoComplete="email" onChange={handleChange} className="bw-input" required autoFocus />
                            </div>
                        </div>

                        {!forgot && (
                            <div className="bw-field">
                                <div className="bw-label-row">
                                    <label className="bw-label" htmlFor="bw-pass">Password</label>
                                    {isLogin && (
                                        <button type="button" className="bw-forgot" onClick={() => { setForgot(true); setNote({ type: '', text: '' }); }}>
                                            Forgot password?
                                        </button>
                                    )}
                                </div>
                                <div className="bw-input-wrap">
                                    <i className="fa-solid fa-lock bw-icon" />
                                    <input id="bw-pass" type={showPass ? 'text' : 'password'} name="password" value={formData.password}
                                        placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                                        onChange={handleChange} className="bw-input bw-input--pass" required />
                                    <button type="button" className="bw-eye" onClick={() => setShowPass((v) => !v)}
                                        aria-label={showPass ? 'Hide password' : 'Show password'} aria-pressed={showPass}>
                                        <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                                    </button>
                                </div>
                            </div>
                        )}

                        <button type="submit" disabled={loading} className={`bw-submit${loading ? ' bw-submit--loading' : ''}`}>
                            {loading ? <span className="bw-spinner" aria-label="Please wait" /> : <>{submitLabel} <i className="fa-solid fa-arrow-right" /></>}
                        </button>

                        {forgot && (
                            <button type="button" className="bw-back" onClick={() => { setForgot(false); setNote({ type: '', text: '' }); }}>
                                <i className="fa-solid fa-arrow-left" /> Back to sign in
                            </button>
                        )}
                    </form>

                    {!forgot && !isLogin && (
                        <ul className="bw-perks">
                            <li><i className="fa-solid fa-check" /> Free plan: 10 invoices to start</li>
                            <li><i className="fa-solid fa-check" /> No credit card needed</li>
                        </ul>
                    )}

                    {!forgot && !isLogin && (
                        <p className="bw-legal">
                            By creating an account you agree to our{' '}
                            <Link to="/terms-of-service" onClick={close}>Terms</Link> and{' '}
                            <Link to="/privacy-policy" onClick={close}>Privacy Policy</Link>.
                        </p>
                    )}
                </div>

            </div>
        </div>
    );
};

export default LoginPopUp;
