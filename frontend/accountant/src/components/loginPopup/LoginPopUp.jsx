import React, { useState, useContext, useEffect, useRef } from 'react';
import './LoginPopUp.css';
import axios from 'axios';
import { Context } from '../../context/Context';
import { toast } from 'react-toastify';
import { useNavigate, Link } from 'react-router-dom';
import { assests } from '../../assets/assests';
import { clearRef, getRef } from '../../utils/referral';

/* Security illustration for the right panel (drawn in the app palette). */
const Illustration = () => (
    <svg className="bw-illo" viewBox="0 0 600 660" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <g className="bw-il-float">
            <path d="M70 60 Q70 40 100 36 Q130 40 130 60 L130 110 Q130 140 100 160 Q70 140 70 110 Z" fill="#E4E8F5" />
            <circle cx="100" cy="92" r="9" fill="#B9C2E3" /><rect x="97" y="96" width="6" height="22" rx="3" fill="#B9C2E3" />
        </g>
        {/* browser card */}
        <rect x="250" y="24" width="304" height="268" rx="14" fill="#fff" stroke="#121212" strokeWidth="1.4" />
        <circle cx="274" cy="48" r="6" fill="#121212" /><circle cx="294" cy="48" r="6" fill="#121212" /><circle cx="314" cy="48" r="6" fill="#121212" />
        <line x1="262" y1="64" x2="542" y2="64" stroke="#121212" strokeOpacity=".35" />
        <g className="bw-il-pulse" style={{ transformOrigin: '402px 140px' }}>
            <ellipse cx="402" cy="140" rx="56" ry="22" fill="none" stroke="#485EB0" strokeOpacity=".35" transform="rotate(-25 402 140)" />
            <ellipse cx="402" cy="140" rx="56" ry="22" fill="none" stroke="#485EB0" strokeOpacity=".35" transform="rotate(25 402 140)" />
            <path d="M384 140 V122 a18 18 0 0 1 36 0 V140" fill="none" stroke="#75A7E8" strokeWidth="9" />
            <rect x="372" y="138" width="60" height="46" rx="8" fill="#485EB0" />
            <circle cx="402" cy="157" r="6" fill="#E4E8F5" /><rect x="400" y="160" width="4" height="14" rx="2" fill="#E4E8F5" />
        </g>
        <text x="402" y="228" textAnchor="middle" fontSize="15" fontWeight="700" fill="#121212">username@gmail.com</text>
        <text x="402" y="272" textAnchor="middle" fontSize="30" fontWeight="700" letterSpacing="3" fill="#121212">********</text>
        {/* code bubble */}
        <g className="bw-il-float2">
            <path d="M150 156 H282 a6 6 0 0 1 6 6 V218 a6 6 0 0 1 -6 6 H236 L224 244 L212 224 H150 a6 6 0 0 1 -6 -6 V162 a6 6 0 0 1 6 -6 Z" fill="#fff" stroke="#121212" strokeWidth="1.2" />
            <text x="216" y="176" textAnchor="middle" fontSize="9" fontWeight="700" fill="#121212">YOUR CODE</text>
            <text x="216" y="206" textAnchor="middle" fontSize="26" letterSpacing="5" fill="#485EB0">64370</text>
        </g>
        {/* enter code card */}
        <rect x="332" y="316" width="250" height="150" rx="10" fill="#fff" stroke="#121212" strokeWidth="1.2" />
        <circle cx="352" cy="334" r="5" fill="#121212" /><circle cx="368" cy="334" r="5" fill="#121212" /><circle cx="384" cy="334" r="5" fill="#121212" />
        <line x1="342" y1="346" x2="572" y2="346" stroke="#121212" strokeOpacity=".35" />
        <text x="457" y="382" textAnchor="middle" fontSize="14" fontWeight="800" fill="#121212">ENTER CODE</text>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={352 + i * 44} y="400" width="34" height="46" rx="6" fill="#EEF0F7" />)}
        <rect x="358" y="438" width="22" height="2.5" fill="#485EB0" className="bw-il-caret" />
        {/* boxes */}
        <rect x="360" y="560" width="190" height="34" fill="#E9EAF0" /><rect x="340" y="596" width="230" height="44" fill="#E9EAF0" />
        <rect x="400" y="572" width="30" height="8" fill="#75A7E8" /><rect x="380" y="612" width="30" height="8" fill="#75A7E8" />
        {/* plant */}
        <g className="bw-il-sway" style={{ transformOrigin: '506px 590px' }}>
            {[-50, -30, -10, 10, 30, 50].map((r, i) => <ellipse key={i} cx="506" cy="520" rx="11" ry="62" fill="#1c2540" transform={`rotate(${r} 506 590)`} />)}
        </g>
        <path d="M468 590 H544 L536 640 H476 Z" fill="#3A4E9A" />
        {/* woman */}
        <rect x="112" y="486" width="190" height="96" rx="8" fill="#3A4E9A" />
        <rect x="150" y="582" width="8" height="78" fill="#121212" />
        <path d="M120 430 Q112 520 170 528 L292 500 Q330 470 300 430 Z" fill="#485EB0" />
        <path d="M262 470 Q300 520 296 580 L318 620 L350 616 L300 540 Q310 500 290 470 Z" fill="#485EB0" />
        <path d="M260 600 L300 590 L322 628 L270 636 Z" fill="#121212" />
        <path d="M100 330 Q96 290 130 282 L186 282 Q214 292 214 330 L226 420 L112 424 Z" fill="#121212" />
        <circle cx="156" cy="244" r="38" fill="#FFD3C2" />
        <path d="M120 240 Q118 200 160 202 Q196 206 192 240 Q176 222 150 226 Q132 230 120 240 Z" fill="#121212" />
        <circle cx="124" cy="214" r="14" fill="#121212" />
        <path d="M168 252 Q176 262 190 252" stroke="#C0505A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <rect x="146" y="278" width="20" height="16" fill="#FFD3C2" />
        <path d="M206 306 Q246 320 250 350 L238 354 Q232 334 204 326 Z" fill="#FFD3C2" />
        <rect x="236" y="296" width="18" height="46" rx="4" fill="#121212" transform="rotate(32 245 320)" />
        <path d="M172 400 L318 384 L324 450 L160 456 Z" fill="#75A7E8" stroke="#121212" strokeWidth="1.2" />
        <circle cx="244" cy="418" r="5" fill="#fff" />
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
        const prevHtml = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
            document.documentElement.style.overflow = prevHtml;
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
            // a new account carries the partner code from the link that brought the visitor, if any
            const { data } = await axios.post(endpoint, isLogin ? formData : { ...formData, ref: getRef() || undefined });
            if (!isLogin) clearRef();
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
            const { data } = await axios.post(`${API_URL}/user/google`, { credential: response.credential, ref: getRef() || undefined });
            if (/registered/i.test(data?.message || '')) clearRef();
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

        let t;
        const onResize = () => { clearTimeout(t); t = setTimeout(draw, 200); };
        window.addEventListener('resize', onResize);
        const stopResize = () => { clearTimeout(t); window.removeEventListener('resize', onResize); };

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
            return () => { cancelled = true; stopResize(); s.removeEventListener('load', draw); };
        }
        return () => { cancelled = true; stopResize(); };
    }, [googleClient, forgot]);

    const title = forgot ? 'Reset your password' : isLogin ? 'Welcome back' : 'Create your account';
    const sub = forgot
        ? "Enter your email and we'll send you a link to set a new password."
        : isLogin ? 'Sign in to pick up where you left off.' : 'Free to start. Your first invoice takes about a minute.';
    const submitLabel = forgot ? 'Send reset link' : isLogin ? 'Sign in' : 'Create my account';

    return (
        <div className="bw-overlay" role="dialog" aria-modal="true" aria-labelledby="bw-title">
            <div className="bw-container">

                {/* ── Left: the form ── */}
                <div className="bw-right">
                    {!loading && (
                        <button type="button" className="bw-close" onClick={close} aria-label="Close">
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                        </button>
                    )}

                    <div className="bw-card">
                        <div className="bw-brand">
                            <img src={assests.logo} alt="Bookwisely" className="bw-logo" />
                        </div>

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
                                    <input id="bw-name" type="text" name="name" value={formData.name} placeholder="Your name"
                                        autoComplete="name" onChange={handleChange} className="bw-input" required />
                                </div>
                            )}

                            <div className="bw-field">
                                <label className="bw-label" htmlFor="bw-email">Email</label>
                                <input id="bw-email" type="email" name="email" value={formData.email} placeholder="you@company.com"
                                    autoComplete="email" onChange={handleChange} className="bw-input" required autoFocus />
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
                                        <input id="bw-pass" type={showPass ? 'text' : 'password'} name="password" value={formData.password}
                                            placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                                            autoComplete={isLogin ? 'current-password' : 'new-password'}
                                            onChange={handleChange} className="bw-input bw-input--pass" required />
                                        <button type="button" className="bw-eye" onClick={() => setShowPass((v) => !v)}
                                            aria-label={showPass ? 'Hide password' : 'Show password'} aria-pressed={showPass}>
                                            <i className={`fa-regular ${showPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            <button type="submit" disabled={loading} className={`bw-submit${loading ? ' bw-submit--loading' : ''}`}>
                                {loading ? <span className="bw-spinner" aria-label="Please wait" /> : <>{submitLabel}</>}
                            </button>

                            {forgot && (
                                <button type="button" className="bw-back" onClick={() => { setForgot(false); setNote({ type: '', text: '' }); }}>
                                    <i className="fa-solid fa-arrow-left" /> Back to sign in
                                </button>
                            )}
                        </form>

                        {!forgot && (
                            <p className="bw-switch">
                                {isLogin ? 'New here?' : 'Already have an account?'}
                                <button type="button" onClick={() => switchMode(!isLogin)}>{isLogin ? 'Create account' : 'Sign in'}</button>
                            </p>
                        )}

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

                {/* ── Right: illustration ── */}
                <aside className="bw-left" aria-hidden="true">
                    <Illustration />
                </aside>

            </div>
        </div>
    );
};

export default LoginPopUp;
