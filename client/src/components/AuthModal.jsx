import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Phone, ShieldCheck, Sparkles, Truck, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import UserDetailsForm, { emptyDetails, hasCompleteAddress, validateDetails } from "./UserDetailsForm";
import { useAuth } from "../context/AuthContext";
import api, { imageUrl } from "../utils/axios";
import { sanitizeDigits } from "../utils/numberInput";

const GOOGLE_SCRIPT_ID = "google-identity-services";

const loadGoogleScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });

const passwordScore = (password) => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

const AuthBrand = ({ logo, siteName }) => (
  <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-gold">
    {logo ? (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-white/95 p-1 shadow-sm">
        <img src={imageUrl(logo)} alt={siteName} className="h-full w-full object-contain" />
      </span>
    ) : (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-gold/40 bg-gold/10 font-display text-[13px] font-semibold leading-none text-gold">
        SM
      </span>
    )}
    <span>{siteName}</span>
  </p>
);

const AuthModal = () => {
  const { authOpen, authMode, closeAuth, completeLogin, loading, sendOtp, verifyOtp, googleLogin, login, register, forgotPassword, saveProfile } = useAuth();
  const [mode, setMode] = useState(authMode === "admin" ? "email" : "otp");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [details, setDetails] = useState(emptyDetails);
  const [needsDetails, setNeedsDetails] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailForm, setEmailForm] = useState({ email: "", password: "", remember: true });
  const [signupForm, setSignupForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [forgotEmail, setForgotEmail] = useState("");
  const [settings, setSettings] = useState({ siteName: "SM Collections", logo: "" });
  const googleButtonRef = useRef(null);
  const otpRefs = useRef([]);
  const score = useMemo(() => passwordScore(signupForm.password), [signupForm.password]);

  useEffect(() => {
    if (authOpen) {
      setMode(authMode === "admin" ? "email" : "otp");
      setOtp(["", "", "", "", "", ""]);
      setNeedsDetails(false);
      setOtpSent(false);
    }
  }, [authOpen, authMode]);

  useEffect(() => {
    if (!authOpen) return undefined;
    let active = true;
    api.get("/settings")
      .then(({ data }) => {
        if (!active) return;
        setSettings({
          siteName: data.siteName === "SM Collection" ? "SM Collections" : data.siteName || "SM Collections",
          logo: data.logo || ""
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authOpen]);

  useEffect(() => {
    if (!authOpen || secondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => setSecondsLeft((value) => Math.max(value - 1, 0)), 1000);
    return () => window.clearInterval(timer);
  }, [authOpen, secondsLeft]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && authOpen) closeAuth();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authOpen, closeAuth]);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!authOpen || !clientId || !googleButtonRef.current || !["otp", "email", "signup"].includes(mode)) return undefined;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            const data = await googleLogin(credential);
            if (hasCompleteAddress(data.user)) completeLogin(data.user);
            else {
              setDetails({ ...emptyDetails, fullName: data.user.name || "", email: data.user.email || "", phone: data.user.phone || "" });
              setNeedsDetails(true);
            }
          }
        });
        googleButtonRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: "outline",
          size: "large",
          width: Math.min(360, googleButtonRef.current.offsetWidth || 320),
          text: "continue_with",
          shape: "rectangular"
        });
      })
      .catch(() => toast.error("Google login could not be loaded"));
    return () => {
      cancelled = true;
    };
  }, [authOpen, completeLogin, googleLogin, mode]);

  useEffect(() => {
    const code = otp.join("");
    if (otpSent && code.length === 6) {
      verifyOtp({ phone, otp: code }).then((data) => {
        if (hasCompleteAddress(data.user)) completeLogin(data.user);
        else {
          setDetails({ ...emptyDetails, fullName: data.user.name === "SM Customer" ? "" : data.user.name || "", email: data.user.email || "", phone });
          setNeedsDetails(true);
        }
      }).catch(() => {});
    }
  }, [otp]);

  const requestOtp = async (event) => {
    event.preventDefault();
    const cleanPhone = sanitizeDigits(phone, 10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return toast.error("Enter a valid 10-digit Indian phone number", { id: "auth-phone" });
    const data = await sendOtp(cleanPhone);
    setPhone(cleanPhone);
    setOtpSent(true);
    setSecondsLeft(data.resendAfter || 30);
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const updateOtp = (index, value) => {
    const digit = sanitizeDigits(value, 1);
    setOtp((current) => current.map((item, itemIndex) => (itemIndex === index ? digit : item)));
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
  };

  const submitEmail = async (event) => {
    event.preventDefault();
    const user = await login(emailForm);
    completeLogin(user);
  };

  const submitSignup = async (event) => {
    event.preventDefault();
    if (signupForm.password !== signupForm.confirmPassword) return toast.error("Passwords do not match");
    if (score < 2) return toast.error("Use a stronger password");
    const user = await register({ ...signupForm, phone: sanitizeDigits(signupForm.phone, 10) });
    completeLogin(user);
  };

  const submitForgot = async (event) => {
    event.preventDefault();
    await forgotPassword(forgotEmail);
    setMode("email");
  };

  const submitDetails = async (event) => {
    event.preventDefault();
    if (!(await validateDetails(details))) return;
    const user = await saveProfile({ name: details.fullName, email: details.email, address: details });
    completeLogin(user);
  };

  const resendOtp = async () => {
    if (secondsLeft > 0) return;
    const data = await sendOtp(phone);
    setSecondsLeft(data.resendAfter || 30);
  };

  return (
    <AnimatePresence>
      {authOpen && (
        <motion.div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4">
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-title"
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 36, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24 }}
              className="grid max-h-[94vh] w-full overflow-hidden rounded-t-2xl border border-white/10 bg-[#080d18] text-white shadow-[0_30px_90px_rgba(0,0,0,0.35)] sm:max-w-5xl sm:rounded-xl md:grid-cols-[0.9fr_1.1fr]"
            >
              <aside className="hidden bg-black p-8 md:flex md:flex-col md:justify-between">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-gold text-black"><ShieldCheck size={25} /></div>
                  <h2 className="mt-8 font-display text-4xl font-semibold leading-tight">Your SM Collections account</h2>
                  <p className="mt-4 text-sm leading-6 text-white/65">Login once for faster checkout, saved details, wishlist, order tracking, and secure admin access.</p>
                </div>
                <div className="grid gap-3 text-sm text-white/75">
                  {[[Truck, "Fast delivery"], [CheckCircle2, "Easy returns"], [LockKeyhole, "Secure payments"], [Sparkles, "Order tracking"]].map(([Icon, label]) => (
                    <p key={label} className="flex items-center gap-2"><Icon size={17} className="text-gold" /> {label}</p>
                  ))}
                </div>
              </aside>

              <div className="min-h-0 overflow-y-auto p-5 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <AuthBrand logo={settings.logo} siteName={settings.siteName} />
                    <h3 id="auth-title" className="mt-2 font-display text-3xl font-semibold">Welcome</h3>
                    <p className="mt-1 text-sm text-white/55">Phone OTP is the fastest way in.</p>
                  </div>
                  <button onClick={closeAuth} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-gold hover:text-black" aria-label="Close login"><X size={20} /></button>
                </div>

                {needsDetails ? (
                  <form onSubmit={submitDetails} className="mt-6">
                    <p className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-white">Complete delivery profile</p>
                    <UserDetailsForm form={details} setForm={setDetails} loading={loading} asForm={false} showButton={false} dark />
                    <button disabled={loading} className="btn-primary mt-5 w-full">{loading ? "Saving..." : "Save and Continue"}</button>
                  </form>
                ) : (
                  <>
                    <div className="mt-6 grid grid-cols-4 rounded-lg bg-white/10 p-1 text-xs sm:text-sm">
                      {[
                        ["otp", "OTP"],
                        ["email", "Login"],
                        ["signup", "Signup"],
                        ["forgot", "Reset"]
                      ].map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setMode(key)} className={`rounded-md px-2 py-2 font-bold transition ${mode === key ? "bg-gold text-black" : "text-white/65 hover:text-white"}`}>{label}</button>
                      ))}
                    </div>

                    <AnimatePresence mode="wait">
                      {mode === "otp" && (
                        <motion.div key="otp" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-6">
                          {!otpSent ? (
                            <form onSubmit={requestOtp}>
                              <label className="block text-sm font-semibold">Mobile number</label>
                              <div className="mt-2 flex h-12 items-center rounded-lg border border-white/15 bg-white/10 px-3 focus-within:border-gold">
                                <Phone size={20} className="text-gold" />
                                <span className="ml-3 border-r border-white/15 pr-3 text-sm font-semibold">+91</span>
                                <input value={phone} onChange={(event) => setPhone(sanitizeDigits(event.target.value, 10))} inputMode="numeric" maxLength={10} min="0" className="min-w-0 flex-grow bg-transparent px-3 text-base outline-none" placeholder="9876543210" aria-label="Mobile number" />
                              </div>
                              <button disabled={loading} className="btn-primary mt-5 w-full">{loading ? "Sending OTP..." : "Send OTP"}</button>
                            </form>
                          ) : (
                            <div>
                              <div className="flex items-center justify-between gap-3">
                                <div><p className="text-sm font-semibold">Enter 6-digit OTP</p><p className="mt-1 text-xs text-white/50">Sent to +91 {phone}</p></div>
                                <button type="button" onClick={() => setOtpSent(false)} className="text-sm font-semibold text-gold">Change</button>
                              </div>
                              <div className="mt-4 grid grid-cols-6 gap-2">
                                {otp.map((digit, index) => (
                                  <input key={index} ref={(node) => { otpRefs.current[index] = node; }} value={digit} onChange={(event) => updateOtp(index, event.target.value)} onKeyDown={(event) => handleOtpKeyDown(index, event)} inputMode="numeric" min="0" className="h-12 rounded-lg border border-white/15 bg-white/10 text-center text-lg font-bold outline-none transition focus:border-gold" maxLength={1} aria-label={`OTP digit ${index + 1}`} />
                                ))}
                              </div>
                              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                                <span className="text-white/50">{secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Did not receive it?"}</span>
                                <button type="button" onClick={resendOtp} disabled={loading || secondsLeft > 0} className="font-semibold text-gold disabled:text-white/35">Resend OTP</button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      )}

                      {mode === "email" && (
                        <motion.form key="email" onSubmit={submitEmail} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-6 grid gap-4">
                          <div className="flex h-12 items-center rounded-lg border border-white/15 bg-white/10 px-3 focus-within:border-gold"><Mail size={20} className="text-gold" /><input className="min-w-0 flex-grow bg-transparent px-3 outline-none" type="email" placeholder="Email address" value={emailForm.email} onChange={(event) => setEmailForm({ ...emailForm, email: event.target.value })} required /></div>
                          <div className="flex h-12 items-center rounded-lg border border-white/15 bg-white/10 px-3 focus-within:border-gold"><LockKeyhole size={20} className="text-gold" /><input className="min-w-0 flex-grow bg-transparent px-3 outline-none" type={showPassword ? "text" : "password"} placeholder="Password" value={emailForm.password} onChange={(event) => setEmailForm({ ...emailForm, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
                          <label className="flex items-center gap-2 text-sm text-white/65"><input type="checkbox" checked={emailForm.remember} onChange={(event) => setEmailForm({ ...emailForm, remember: event.target.checked })} className="accent-gold" /> Remember me</label>
                          <button disabled={loading} className="btn-primary w-full">{loading ? "Signing in..." : "Login"}</button>
                        </motion.form>
                      )}

                      {mode === "signup" && (
                        <motion.form key="signup" onSubmit={submitSignup} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-6 grid gap-4 md:grid-cols-2">
                          <input className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-gold md:col-span-2" placeholder="Full name" value={signupForm.name} onChange={(event) => setSignupForm({ ...signupForm, name: event.target.value })} required />
                          <input className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-gold" type="email" placeholder="Email address" value={signupForm.email} onChange={(event) => setSignupForm({ ...signupForm, email: event.target.value })} required />
                          <input className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-gold" placeholder="Phone number" inputMode="numeric" min="0" maxLength={10} value={signupForm.phone} onChange={(event) => setSignupForm({ ...signupForm, phone: sanitizeDigits(event.target.value, 10) })} required />
                          <input className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-gold" type="password" placeholder="Password" value={signupForm.password} onChange={(event) => setSignupForm({ ...signupForm, password: event.target.value })} required />
                          <input className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-gold" type="password" placeholder="Confirm password" value={signupForm.confirmPassword} onChange={(event) => setSignupForm({ ...signupForm, confirmPassword: event.target.value })} required />
                          <div className="md:col-span-2">
                            <div className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map((item) => <span key={item} className={`h-1.5 rounded-full ${score > item ? "bg-gold" : "bg-white/15"}`} />)}</div>
                            <p className="mt-2 text-xs text-white/50">Use 8+ characters with letters and numbers.</p>
                          </div>
                          <button disabled={loading} className="btn-primary md:col-span-2">{loading ? "Creating..." : "Create Account"}</button>
                        </motion.form>
                      )}

                      {mode === "forgot" && (
                        <motion.form key="forgot" onSubmit={submitForgot} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-6 grid gap-4">
                          <p className="text-sm leading-6 text-white/60">Enter your email and we’ll send a secure reset link that expires in 15 minutes.</p>
                          <div className="flex h-12 items-center rounded-lg border border-white/15 bg-white/10 px-3 focus-within:border-gold"><Mail size={20} className="text-gold" /><input className="min-w-0 flex-grow bg-transparent px-3 outline-none" type="email" placeholder="Email address" value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} required /></div>
                          <button disabled={loading} className="btn-primary w-full">{loading ? "Sending..." : "Send Reset Link"}</button>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-white/35"><span className="h-px flex-grow bg-white/10" /> or <span className="h-px flex-grow bg-white/10" /></div>
                    {import.meta.env.VITE_GOOGLE_CLIENT_ID ? <div ref={googleButtonRef} className="flex min-h-11 justify-center" /> : <div className="rounded-lg border border-dashed border-white/15 p-3 text-center text-sm text-white/45">Add VITE_GOOGLE_CLIENT_ID to enable Google login.</div>}
                  </>
                )}
                <p className="mt-6 text-center text-xs leading-5 text-white/45">By continuing, you agree to SM Collections terms, privacy policy, and secure account access.</p>
              </div>
            </motion.section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
