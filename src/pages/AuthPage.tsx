import { ArrowRight, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import type { Role } from "../types";

export function AuthPage({
  auth,
  user,
  role,
  ready,
  statusError,
  onAuthenticated,
  onGoogleSignIn,
  onPasswordReset,
  onOpenEmergency,
}: {
  auth: Auth | null;
  user: User | null;
  role: Role;
  ready: boolean;
  statusError: string;
  onAuthenticated: (user: User) => void;
  onGoogleSignIn: () => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onOpenEmergency: () => void;
}) {
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "reset">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleGoogleClick = async () => {
    if (!auth) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await onGoogleSignIn();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Google sign-in could not be started.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "reset") {
        await onPasswordReset(email.trim());
        setNotice("If an account exists for that email, a password reset link has been sent.");
        return;
      }
      if (mode === "sign-up") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: name.trim() });
        setNotice("Your member account is ready. You are signed in.");
        onAuthenticated(credential.user);
      } else {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthenticated(credential.user);
      }
    } catch (requestError) {
      const code =
        requestError && typeof requestError === "object" && "code" in requestError && typeof requestError.code === "string"
          ? requestError.code
          : "";
      const messages: Record<string, string> = {
        "auth/email-already-in-use": "An account already uses this email. Switch to Sign in instead.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/invalid-credential": "Email or password is incorrect.",
        "auth/user-disabled": "This account is disabled. Contact the site administrator.",
        "auth/weak-password": "Choose a stronger password with at least 6 characters.",
        "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase Authentication yet.",
        "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
        "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again.",
        "auth/popup-closed-by-user": "Google sign-in popup was closed before finishing.",
      };
      setError(messages[code] || (requestError instanceof Error ? requestError.message : "Authentication failed. Try again."));
    } finally {
      setBusy(false);
      setPassword("");
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card content-card">
        <div className="brand-mark auth-mark"><span>o</span></div>
        <div className="eyebrow">ONEHUB ACCOUNT</div>
        <h1>
          {user
            ? "You’re signed in"
            : mode === "sign-in"
              ? "Welcome back"
              : mode === "sign-up"
                ? "Create your account"
                : "Reset your password"}
        </h1>
        <p className="auth-intro">
          {user
            ? "Your OneHub identity is connected to Firebase Authentication."
            : mode === "reset"
              ? "Enter your account email to receive a password reset link from Firebase."
              : "Sign in securely or create a member account to continue."}
        </p>

        {!auth && (
          <div className="auth-alert" role="status">
            <strong>Firebase Authentication is not configured</strong>
            <span>Add the Firebase web app settings to enable account sign-in. No demo passwords are built into OneHub.</span>
          </div>
        )}
        {statusError && <div className="auth-alert auth-error" role="alert">{statusError}</div>}
        {!ready && <div className="auth-alert" role="status">Checking your sign-in session…</div>}

        {user ? (
          <>
            <div className="auth-signed-in">
              <ShieldCheck size={18} />
              <span>
                <strong>{user.email}</strong>
                <small>{ready ? `${role} role` : "Checking role…"}</small>
              </span>
            </div>
            <button className="button button-primary auth-open" type="button" onClick={() => onAuthenticated(user)}>
              Open OneHub <ArrowRight size={15} />
            </button>
          </>
        ) : (
          <>
            <form className="auth-form" onSubmit={submit}>
              {mode === "sign-up" && (
                <label>
                  Full name
                  <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
                </label>
              )}
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
              {mode !== "reset" && (
                <label>
                  Password
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                    minLength={mode === "sign-up" ? 6 : undefined}
                    required
                  />
                </label>
              )}
              {error && <div className="auth-alert auth-error" role="alert">{error}</div>}
              {notice && <div className="auth-alert auth-notice" role="status">{notice}</div>}
              <button className="button button-primary" type="submit" disabled={!auth || busy || !ready}>
                {busy
                  ? "Please wait…"
                  : mode === "sign-in"
                    ? "Sign in"
                    : mode === "sign-up"
                      ? "Create member account"
                      : "Send reset link"}
                <ArrowRight size={15} />
              </button>
            </form>

            {mode !== "reset" && (
              <>
                <div className="auth-divider"><span>or</span></div>
                <button
                  className="button button-outline auth-google"
                  type="button"
                  onClick={() => void handleGoogleClick()}
                  disabled={!auth || busy || !ready}
                >
                  {busy ? "Connecting…" : "Continue with Google"}
                </button>
              </>
            )}

            <div className="auth-mode-links">
              {mode === "sign-in" && (
                <>
                  <button
                    className="auth-mode-toggle"
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError("");
                      setNotice("");
                    }}
                  >
                    Forgot password?
                  </button>
                  <button
                    className="auth-mode-toggle"
                    type="button"
                    onClick={() => {
                      setMode("sign-up");
                      setError("");
                      setNotice("");
                    }}
                  >
                    New to OneHub? Create an account
                  </button>
                </>
              )}
              {mode !== "sign-in" && (
                <button
                  className="auth-mode-toggle"
                  type="button"
                  onClick={() => {
                    setMode("sign-in");
                    setError("");
                    setNotice("");
                  }}
                >
                  Back to sign in
                </button>
              )}
            </div>
          </>
        )}

        <button className="auth-emergency-cta" type="button" onClick={onOpenEmergency}>
          <ShieldAlert size={16} />
          <span>Emergency help (112) — no sign-in needed</span>
          <ArrowRight size={14} />
        </button>

        <div className="auth-security">
          <ShieldCheck size={16} />
          <span>New accounts are members by default. Admin and provider roles require trusted server-side provisioning.</span>
        </div>
        <div className="auth-local-warning">
          This is still a demo app: saved items, profile details, and uploaded documents are stored in this browser, not a private cloud vault.
        </div>
      </div>

      <div className="auth-side-copy">
        <span>Everything important.</span>
        <strong>One connected experience.</strong>
        <p>Discover education, finance, healthcare, and agriculture services in one place.</p>
      </div>
    </section>
  );
}
