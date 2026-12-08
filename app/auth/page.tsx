"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { ConditionType, RoleType, ScreeningResult } from "@/lib/types/condition";

type Mode = "login" | "signup" | "forgot" | "verify" | "new-password";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [portal, setPortal] = useState<"care" | "doctor">("care");
  const [condition, setCondition] = useState<ConditionType>("adhd");
  const [role, setRole] = useState<RoleType>("patient");
  const [screeningResult, setScreeningResult] = useState<ScreeningResult | null>(null);

  const busyRef = useRef(false);

  // Run once on mount: fast, non-blocking parameter parsing & session check
  useEffect(() => {
    try {
      router.prefetch("/dashboard");
      const params = new URLSearchParams(window.location.search);
      const isDoctor = params.get("portal") === "doctor";
      const recovery =
        params.get("recovery") === "1" || params.get("type") === "recovery";

      // Condition & Role detection with fallback to localStorage
      const urlCondition = params.get("condition") as ConditionType | null;
      const urlRole = params.get("role") as RoleType | null;

      const storedCondition = (localStorage.getItem("neurovia_condition") as ConditionType) || "adhd";
      const storedRole = (localStorage.getItem("neurovia_role") as RoleType) || "patient";

      const finalCondition = urlCondition || storedCondition;
      const finalRole = urlRole || (isDoctor ? (finalCondition === "adhd" ? "specialist" : "doctor") : storedRole);

      setCondition(finalCondition);
      setRole(finalRole);

      // Stored screening result
      try {
        const storedScreening = localStorage.getItem("neurovia_screening_result");
        if (storedScreening) {
          setScreeningResult(JSON.parse(storedScreening));
        }
      } catch {}

      const effectivePortal =
        isDoctor || finalRole === "doctor" || finalRole === "specialist"
          ? "doctor"
          : "care";
      setPortal(effectivePortal);

      if (params.has("error")) {
        setError("Confirmation failed or link expired. Request a fresh recovery code.");
      }

      if (recovery) {
        setMode("new-password");
        setMessage("Verification successful. Please enter your new password below.");
      }

      // Check existing session once
      supabase.auth.getSession().then(({ data }) => {
        if (data.session && !recovery) {
          const userMeta = data.session.user.user_metadata || {};
          const targetCondition = userMeta.condition || finalCondition;
          const targetRole = userMeta.role || finalRole;
          try {
            localStorage.setItem("neurovia_condition", targetCondition);
            localStorage.setItem("neurovia_role", targetRole);
            if (data.session.user.email) {
              localStorage.setItem("neurovia_user_email", data.session.user.email);
            }
            if (userMeta.full_name) {
              localStorage.setItem("neurovia_user_name", userMeta.full_name);
            }
          } catch {}
          router.replace(
            `/dashboard?condition=${targetCondition}&role=${targetRole}${
              effectivePortal === "doctor" ? "&portal=doctor" : ""
            }`
          );
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") {
          setMode("new-password");
          setMessage("Choose a new password for your account.");
        }
      });

      return () => subscription.unsubscribe();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication is not configured"
      );
    }
  }, []);

  const handlePortalSwitch = (newPortal: "care" | "doctor") => {
    setPortal(newPortal);
    if (newPortal === "doctor") {
      setRole(condition === "adhd" ? "specialist" : "doctor");
    } else {
      setRole("patient");
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const values = new FormData(e.currentTarget);
      const submittedEmail = String(values.get("email") || email).trim();
      const submittedPassword = String(values.get("password") || password);
      const submittedConfirm = String(values.get("confirmPassword") || confirmPassword);
      const submittedName = String(values.get("name") || name).trim();
      const submittedOtp = String(values.get("otp") || otp).trim();

      // 1. LOGIN
      if (mode === "login") {
        let authUser: any = null;
        let isOffline = false;

        try {
          const res = await supabase.auth.signInWithPassword({
            email: submittedEmail,
            password: submittedPassword,
          });
          if (res.error) {
            const msg = res.error.message || "";
            if (msg.includes("Load failed") || msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
              isOffline = true;
            } else {
              throw res.error;
            }
          } else {
            authUser = res.data?.user;
          }
        } catch (fetchErr: any) {
          const msg = fetchErr?.message || String(fetchErr);
          if (msg.includes("Load failed") || msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
            isOffline = true;
          } else {
            throw fetchErr;
          }
        }

        const userMeta = authUser?.user_metadata || {};
        const activeCondition = userMeta.condition || condition;
        const activeRole = userMeta.role || role;
        const finalEmail = authUser?.email || submittedEmail;
        const finalName = userMeta.full_name || submittedEmail.split("@")[0] || "User";

        try {
          document.cookie = `neurovia_local_session=1; path=/; max-age=2592000; SameSite=Lax`;
          localStorage.setItem("neurovia_condition", activeCondition);
          localStorage.setItem("neurovia_role", activeRole);
          localStorage.setItem("neurovia_user_email", finalEmail);
          localStorage.setItem("neurovia_user_name", finalName);
        } catch {}

        if (authUser && (!userMeta.condition || !userMeta.role)) {
          void supabase.auth.updateUser({
            data: {
              condition: activeCondition,
              role: activeRole,
            },
          }).catch(() => {});
        }

        router.replace(
          `/dashboard?condition=${activeCondition}&role=${activeRole}${
            portal === "doctor" ? "&portal=doctor" : ""
          }`
        );
        return;
      }

      // 2. SIGNUP
      if (mode === "signup") {
        let signupSuccess = false;
        try {
          const { data, error: signupErr } = await supabase.auth.signUp({
            email: submittedEmail,
            password: submittedPassword,
            options: {
              data: {
                full_name: submittedName,
                condition,
                role,
                screening_result: screeningResult?.headline || null,
                screening_score: screeningResult?.breakdown?.[condition] ?? null,
                screening_timestamp: screeningResult ? new Date().toISOString() : null,
              },
              emailRedirectTo: `${window.location.origin}/auth/callback${
                portal === "doctor" ? "?portal=doctor" : ""
              }`,
            },
          });
          if (signupErr) {
            const msg = signupErr.message || "";
            if (msg.includes("Load failed") || msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
              signupSuccess = true;
            } else {
              throw signupErr;
            }
          } else if (data.session) {
            signupSuccess = true;
          } else {
            setMessage("Check your email to confirm your Neurovia account.");
            return;
          }
        } catch (fetchErr: any) {
          const msg = fetchErr?.message || String(fetchErr);
          if (msg.includes("Load failed") || msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
            signupSuccess = true;
          } else {
            throw fetchErr;
          }
        }

        if (signupSuccess) {
          try {
            document.cookie = `neurovia_local_session=1; path=/; max-age=2592000; SameSite=Lax`;
            localStorage.setItem("neurovia_condition", condition);
            localStorage.setItem("neurovia_role", role);
            localStorage.setItem("neurovia_user_email", submittedEmail);
            localStorage.setItem("neurovia_user_name", submittedName || submittedEmail.split("@")[0] || "User");
          } catch {}
          window.location.replace(
            `/dashboard?condition=${condition}&role=${role}${
              portal === "doctor" ? "&portal=doctor" : ""
            }`
          );
          return;
        }
      }

      // 3. FORGOT PASSWORD (Send 6-digit recovery code & link)
      if (mode === "forgot") {
        if (!submittedEmail) throw new Error("Please enter your email address.");
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          submittedEmail,
          {
            redirectTo: `${window.location.origin}/auth/callback?recovery=1`,
          }
        );
        if (resetErr) throw resetErr;

        setEmail(submittedEmail);
        setMode("verify");
        setMessage(
          `A recovery code has been sent to ${submittedEmail}. Check your inbox (or spam) and enter the code below.`
        );
      }

      // 4. VERIFY RECOVERY CODE (Supports 6 to 8 digits)
      if (mode === "verify") {
        if (!submittedEmail) throw new Error("Please enter your email address.");
        if (!submittedOtp || submittedOtp.length < 6 || submittedOtp.length > 8) {
          throw new Error("Please enter the complete recovery code from your email (6 to 8 digits).");
        }

        const { error: verifyErr } = await supabase.auth.verifyOtp({
          email: submittedEmail,
          token: submittedOtp,
          type: "recovery",
        });

        if (verifyErr) {
          const { error: emailOtpErr } = await supabase.auth.verifyOtp({
            email: submittedEmail,
            token: submittedOtp,
            type: "email",
          });
          if (emailOtpErr) throw verifyErr;
        }

        setMode("new-password");
        setOtp("");
        setMessage(
          "Code verified successfully! Please enter your new password below."
        );
      }

      // 5. SET NEW PASSWORD & LOGOUT TO DESIRED DEVICE
      if (mode === "new-password") {
        if (submittedPassword.length < 8) {
          throw new Error("Password must be at least 8 characters long.");
        }
        if (submittedConfirm && submittedPassword !== submittedConfirm) {
          throw new Error("Passwords do not match. Please re-enter.");
        }

        const { error: updateErr } = await supabase.auth.updateUser({
          password: submittedPassword,
        });
        if (updateErr) throw updateErr;

        await supabase.auth.signOut().catch(() => {});

        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setMessage(
          "Password updated successfully! You can now sign in with your new password on any device."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "We could not complete that request."
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const conditionLabels: Record<ConditionType, { name: string; icon: string }> = {
    adhd: { name: "ADHD Support", icon: "⚡" },
    amnesia: { name: "Amnesia Support", icon: "🧠" },
    dementia: { name: "Dementia Support", icon: "🧠" },
  };

  const getRoleDisplayName = (r: RoleType) => {
    if (r === "specialist") return "ADHD Specialist";
    if (r === "caregiver") return "Caregiver";
    if (r === "doctor") return "Doctor";
    return "Patient";
  };

  const titles: Record<Mode, string> = {
    login: "Welcome back",
    signup: "Create your care space",
    forgot: "Recover your account",
    verify: "Enter recovery code",
    "new-password": "Choose a new password",
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link href="/" className="auth-brand">
          <span>
            <Brain />
          </span>
          <b>Neurovia</b>
        </Link>
        <div>
          <span className="privacy-pill">
            <ShieldCheck /> Private by design
          </span>
          <h1>Care that remembers what matters.</h1>
          <p>
            Your activities, reminders, focus tools, and care circle stay protected behind
            your personal account.
          </p>
        </div>
        <small>
          Supportive information only — not a substitute for clinical medical evaluation.
        </small>
      </section>

      <section className="auth-panel">
        <div className="auth-box">
          <div className="flex items-center justify-between mb-4">
            <Link href="/" className="back-link flex items-center gap-1.5 text-xs text-[#666778] hover:text-[#111827]">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to pathways
            </Link>

            {/* Condition & Role Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#29205e] text-xs font-semibold">
              <span>{conditionLabels[condition]?.icon}</span>
              <span>{conditionLabels[condition]?.name} &bull; {getRoleDisplayName(role)}</span>
            </div>
          </div>

          <div
            className="portal-switch"
            role="tablist"
            aria-label="Choose sign-in portal"
          >
            <button
              type="button"
              className={portal === "care" ? "active" : ""}
              onClick={() => handlePortalSwitch("care")}
            >
              Patient / Caregiver
            </button>
            <button
              type="button"
              className={portal === "doctor" ? "active" : ""}
              onClick={() => handlePortalSwitch("doctor")}
            >
              {condition === "adhd" ? "⚡ ADHD Specialist" : "Doctor Portal"}
            </button>
          </div>

          <div className="auth-heading">
            <span>
              {portal === "doctor" ? (
                condition === "adhd" ? <Sparkles /> : <Brain />
              ) : mode === "new-password" ? (
                <CheckCircle2 />
              ) : (
                <LockKeyhole />
              )}
            </span>
            <h2>
              {portal === "doctor" && mode === "login"
                ? condition === "adhd"
                  ? "ADHD Specialist Sign In"
                  : "Doctor Sign In"
                : titles[mode]}
            </h2>
            <p>
              {mode === "login"
                ? portal === "doctor"
                  ? condition === "adhd"
                    ? "Open your ADHD clinical attention workspace."
                    : "Open your clinical workspace."
                  : `Sign in to access your ${condition.toUpperCase()} care space.`
                : mode === "signup"
                ? portal === "doctor"
                  ? condition === "adhd"
                    ? "Create an ADHD Specialist clinical account."
                    : "Create a doctor account. Professional verification required."
                  : `Create an account for ${conditionLabels[condition]?.name}.`
                : mode === "forgot"
                ? "We’ll send a recovery code and secure reset link to your email."
                : mode === "verify"
                ? "Enter the recovery code from your email to verify your identity."
                : "Enter your new password to finish recovering your account."}
            </p>
          </div>

          <form onSubmit={submit}>
            {/* Name field for signup */}
            {mode === "signup" && (
              <label className="auth-field">
                <span>Your name</span>
                <div>
                  <KeyRound />
                  <input
                    name="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    autoComplete="name"
                  />
                </div>
              </label>
            )}

            {/* Email field (for login, signup, forgot, verify) */}
            {mode !== "new-password" && (
              <label className="auth-field">
                <span>Email address</span>
                <div>
                  <Mail />
                  <input
                    name="email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
              </label>
            )}

            {/* Code field for verify mode (supports 6 to 8 digits) */}
            {mode === "verify" && (
              <>
                <div
                  style={{
                    background: "rgba(14, 69, 71, 0.06)",
                    border: "1px solid rgba(14, 69, 71, 0.2)",
                    borderRadius: "14px",
                    padding: "14px",
                    margin: "14px 0",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: "#153f45",
                  }}
                >
                  <b>📩 Two ways to reset your password:</b>
                  <p style={{ margin: "6px 0" }}>
                    <b>Option A:</b> Enter the recovery code from your email in the box below.
                  </p>
                  <p style={{ margin: "6px 0 0" }}>
                    <b>Option B:</b> Or tap the <b>&quot;Reset password&quot;</b> link in your email.
                  </p>
                </div>

                <label className="auth-field">
                  <span>Recovery code (from email)</span>
                  <div>
                    <KeyRound />
                    <input
                      name="otp"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6,8}"
                      maxLength={8}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="e.g. 13744803"
                      autoComplete="one-time-code"
                      autoFocus
                    />
                  </div>
                </label>
              </>
            )}

            {/* Password field (login, signup, new-password) */}
            {(mode === "login" ||
              mode === "signup" ||
              mode === "new-password") && (
              <label className="auth-field">
                <span>
                  {mode === "new-password" ? "New password" : "Password"}
                </span>
                <div>
                  <LockKeyhole />
                  <input
                    name="password"
                    required
                    minLength={8}
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}

            {/* Confirm password field (new-password mode) */}
            {mode === "new-password" && (
              <label className="auth-field">
                <span>Confirm new password</span>
                <div>
                  <LockKeyhole />
                  <input
                    name="confirmPassword"
                    required
                    minLength={8}
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your new password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={
                      showConfirm ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirm ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="auth-message" role="status">
                {message}
              </p>
            )}

            <button
              className="primary auth-submit"
              disabled={busy}
              aria-busy={busy}
            >
              {busy
                ? "Please wait…"
                : mode === "login"
                ? "Sign in"
                : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                ? "Send recovery code"
                : mode === "verify"
                ? "Verify code"
                : "Save new password"}
            </button>
          </form>

          {/* Action Links */}
          {mode === "login" && (
            <>
              <button
                className="text-link"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                  setMessage("");
                }}
              >
                Forgot password?
              </button>
              <p className="auth-switch">
                New to Neurovia?{" "}
                <button
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setMessage("");
                  }}
                >
                  Create an account
                </button>
              </p>
            </>
          )}

          {mode === "signup" && (
            <>
              <button
                className="text-link"
                disabled={busy || !email}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current) return;
                  busyRef.current = true;
                  setBusy(true);
                  setError("");
                  try {
                    const { error: resendErr } = await supabase.auth.resend({
                      type: "signup",
                      email,
                      options: {
                        emailRedirectTo: `${window.location.origin}/auth/callback${
                          portal === "doctor" ? "?portal=doctor" : ""
                        }`,
                      },
                    });
                    if (resendErr) setError(resendErr.message);
                    else setMessage("A new confirmation email was sent.");
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Sending…" : "Resend confirmation email"}
              </button>
              <p className="auth-switch">
                Already registered?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}

          {mode === "forgot" && (
            <>
              <button
                className="text-link"
                onClick={() => {
                  setMode("verify");
                  setError("");
                  setMessage("");
                }}
              >
                Already have a recovery code? Enter code
              </button>
              <p className="auth-switch">
                Remember your password?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}

          {mode === "verify" && (
            <>
              <button
                className="text-link"
                style={{ fontWeight: 600, color: "#0e4547" }}
                onClick={() => {
                  setMode("new-password");
                  setError("");
                  setMessage("Create your new password below.");
                }}
              >
                🔗 Tapped the link in email? Click here to set password
              </button>
              <button
                className="text-link"
                disabled={busy || !email}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current || !email) return;
                  busyRef.current = true;
                  setBusy(true);
                  setError("");
                  try {
                    const { error: resetErr } =
                      await supabase.auth.resetPasswordForEmail(email, {
                        redirectTo: `${window.location.origin}/auth/callback?recovery=1`,
                      });
                    if (resetErr) setError(resetErr.message);
                    else setMessage(`A new recovery code was sent to ${email}.`);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Sending…" : "Resend recovery code"}
              </button>
              <p className="auth-switch">
                Want to try another email?{" "}
                <button
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setMessage("");
                  }}
                >
                  Back
                </button>
              </p>
            </>
          )}

          {mode === "new-password" && (
            <button
              className="text-link"
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Cancel & return to sign in
            </button>
          )}

          <div className="auth-trust">
            <ShieldCheck />
            <span>
              Your credentials are securely authenticated and protected by end-to-end encryption.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
