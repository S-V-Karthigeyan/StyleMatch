import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — StyleMatch" },
      {
        name: "description",
        content:
          "Sign in to StyleMatch — your AI-powered wardrobe stylist. Organize your closet, match outfits, and get personal style recommendations.",
      },
      { property: "og:title", content: "Sign in — StyleMatch" },
      {
        property: "og:description",
        content: "Your wardrobe, smarter than you think.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const router = useRouter();

  // login state
  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // register modal state
  const [showRegister, setShowRegister] = useState(false);
  const [regNickname, setRegNickname] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regNicknameError, setRegNicknameError] = useState<string | null>(null);
  const [regPasswordError, setRegPasswordError] = useState<string | null>(null);
  const [regConfirmError, setRegConfirmError] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  // If already signed in, forward to /wardrobe (built later)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/" });
    });
  }, [navigate]);

  // close modal on Escape
  useEffect(() => {
    if (!showRegister) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowRegister(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showRegister]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    if (!credential.trim() || !password) {
      setLoginError("Please enter your credentials");
      return;
    }
    setLoginLoading(true);
    const email = credential.trim();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoginLoading(false);
    if (error) {
      setLoginError("Invalid email or password");
      return;
    }
    await router.invalidate();
    navigate({ to: "/" });
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError(null);
    setRegNicknameError(null);
    setRegPasswordError(null);
    setRegConfirmError(null);

    let ok = true;
    if (!regNickname.trim()) {
      setRegNicknameError("Nickname is required");
      ok = false;
    }
    if (regPassword.length < 6) {
      setRegPasswordError("Password must be at least 6 characters");
      ok = false;
    }
    if (regPassword !== regConfirm) {
      setRegConfirmError("Passwords do not match");
      ok = false;
    }
    if (!regEmail.trim()) {
      setRegError("Email is required");
      ok = false;
    }
    if (!ok) return;

    setRegLoading(true);
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email: regEmail.trim(),
      password: regPassword,
      options: {
        emailRedirectTo: redirectUrl,
        data: { nickname: regNickname.trim() },
      },
    });
    setRegLoading(false);
    if (error) {
      setRegError(
        error.message.toLowerCase().includes("registered")
          ? "Account already exists"
          : error.message,
      );
      return;
    }
    setShowRegister(false);
    setRegisterSuccess(true);
    setCredential(regEmail.trim());
    setRegNickname("");
    setRegEmail("");
    setRegPassword("");
    setRegConfirm("");
  }

  return (
    <div className="flex min-h-screen">
      {/* Brand panel (desktop) */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12 bg-[image:var(--background-image-hero-gradient)]">
        <div className="text-center max-w-sm animate-[fade-in-up_0.4s_cubic-bezier(0.05,0.7,0.1,1)_forwards]">
          <div className="mb-8">
            <span className="text-6xl text-primary-500">◆</span>
          </div>
          <h1
            className="text-white font-bold mb-4"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "48px",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            StyleMatch
          </h1>
          <p className="text-gray-400 leading-relaxed" style={{ fontSize: 16 }}>
            Your wardrobe,
            <br />
            smarter than you think.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-6 lg:p-16 bg-[#FAFAFA]">
        <div className="w-full max-w-md animate-[fade-in-up_0.4s_cubic-bezier(0.05,0.7,0.1,1)_forwards]">
          {/* Mobile logo */}
          <div className="text-center mb-8 lg:hidden">
            <span className="text-4xl text-primary-500">◆</span>
          </div>

          <h1
            className="text-gray-900 font-bold mb-1"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 32,
              lineHeight: 1.2,
              letterSpacing: "-0.01em",
            }}
          >
            Welcome back
          </h1>
          <p className="text-gray-500 mb-8" style={{ fontSize: 16 }}>
            Sign in to your StyleMatch account
          </p>

          {registerSuccess && (
            <div className="mb-6 px-4 py-3 bg-success-50 border border-success-200 text-success-700 rounded-xl flex items-center gap-2 animate-[fade-in_0.3s_ease_forwards]" style={{ fontSize: 14 }}>
              <i className="fa-solid fa-check-circle text-success-500" />
              <span>Registration successful, please log in</span>
            </div>
          )}

          <form onSubmit={handleLogin} noValidate>
            <div className="space-y-1.5 mb-4">
              <label htmlFor="login-credential" className="block text-gray-700" style={{ fontSize: 14, fontWeight: 500 }}>
                Email
              </label>
              <input
                id="login-credential"
                type="text"
                autoComplete="username"
                placeholder="Enter your email"
                value={credential}
                onChange={(e) => setCredential(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
              />
            </div>

            <div className="space-y-1.5 mb-2">
              <label htmlFor="login-password" className="block text-gray-700" style={{ fontSize: 14, fontWeight: 500 }}>
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-11 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((v) => !v)}
                  aria-label={showLoginPassword ? "Hide password" : "Show password"}
                  aria-pressed={showLoginPassword}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
                >
                  <i className={`fa-solid ${showLoginPassword ? "fa-eye-slash" : "fa-eye"}`} />
                </button>
              </div>
            </div>

            {loginError && (
              <div className="mt-4 mb-4 px-4 py-3 bg-error-50 border border-error-200 text-error-700 rounded-xl flex items-center gap-2 animate-[fade-in_0.3s_ease_forwards]" style={{ fontSize: 14 }} role="alert">
                <i className="fa-solid fa-exclamation-circle" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="mt-4 w-full px-6 py-3 text-white font-semibold rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-[0.97] disabled:hover:translate-y-0"
              style={{
                background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)",
                boxShadow: "0 4px 14px rgba(212,56,106,0.25)",
                fontSize: 14,
                letterSpacing: "0.01em",
              }}
            >
              {loginLoading ? (
                <>
                  <span className="btn-spinner" />
                  <span>Logging in...</span>
                </>
              ) : (
                <span>Login</span>
              )}
            </button>

            <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
              <div className="flex-1 h-px bg-gray-200" />
              <span>OR</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <button
              type="button"
              onClick={async () => {
                const result = await lovable.auth.signInWithOAuth("google", {
                  redirect_uri: window.location.origin,
                });
                if (result.error) {
                  setLoginError("Google sign-in failed. Please try again.");
                  return;
                }
                if (result.redirected) return;
                await router.invalidate();
                navigate({ to: "/" });
              }}
              className="w-full px-6 py-3 bg-white border border-gray-200 text-gray-700 font-semibold rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 hover:bg-gray-50 hover:-translate-y-0.5 active:scale-[0.97]"
              style={{ fontSize: 14 }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>

            <div className="mt-6 text-center">
              <span className="text-gray-500" style={{ fontSize: 14 }}>
                Don't have an account?
              </span>
              <button
                type="button"
                onClick={() => setShowRegister(true)}
                className="ml-1 font-semibold text-primary-500 hover:text-primary-600 transition-colors bg-transparent border-none cursor-pointer"
                style={{ fontSize: 14 }}
              >
                Register
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Register modal */}
      {showRegister && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Register"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.4)" }}
          onClick={(e) => e.target === e.currentTarget && setShowRegister(false)}
        >
          <div
            className="bg-white p-8 w-full max-w-[420px] animate-[scale-in_0.3s_cubic-bezier(0.05,0.7,0.1,1)_forwards] relative"
            style={{
              borderRadius: 24,
              boxShadow: "0 20px 40px rgba(0,0,0,0.15), 0 8px 16px rgba(0,0,0,0.10)",
            }}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setShowRegister(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <i className="fa-solid fa-xmark text-lg" />
            </button>

            <h2
              className="text-gray-900 font-bold mb-1"
              style={{ fontFamily: "var(--font-display)", fontSize: 24, lineHeight: 1.3 }}
            >
              Create account
            </h2>
            <p className="text-gray-500 mb-6" style={{ fontSize: 14 }}>
              Join StyleMatch and organize your wardrobe
            </p>

            <form onSubmit={handleRegister} noValidate>
              {regError && (
                <div className="mb-4 px-4 py-3 bg-error-50 border border-error-200 text-error-700 rounded-xl flex items-center gap-2 animate-[fade-in_0.3s_ease_forwards]" style={{ fontSize: 14 }} role="alert">
                  <i className="fa-solid fa-exclamation-circle" />
                  <span>{regError}</span>
                </div>
              )}

              <FormField
                id="reg-nickname"
                label="Nickname"
                required
                value={regNickname}
                onChange={setRegNickname}
                placeholder="Your nickname"
                maxLength={50}
                error={regNicknameError}
              />
              <FormField
                id="reg-email"
                type="email"
                label="Email"
                required
                value={regEmail}
                onChange={setRegEmail}
                placeholder="your@email.com"
              />
              <FormField
                id="reg-password"
                type="password"
                label="Password"
                required
                value={regPassword}
                onChange={setRegPassword}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                error={regPasswordError}
              />
              <FormField
                id="reg-confirm"
                type="password"
                label="Confirm Password"
                required
                value={regConfirm}
                onChange={setRegConfirm}
                placeholder="Re-enter password"
                autoComplete="new-password"
                error={regConfirmError}
                marginBottomClass="mb-6"
              />

              <button
                type="submit"
                disabled={regLoading}
                className="w-full px-6 py-3 text-white font-semibold rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-[0.97] disabled:hover:translate-y-0"
                style={{
                  background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)",
                  boxShadow: "0 4px 14px rgba(212,56,106,0.25)",
                  fontSize: 14,
                  letterSpacing: "0.01em",
                }}
              >
                {regLoading ? (
                  <>
                    <span className="btn-spinner" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <span>Register</span>
                )}
              </button>

              <div className="mt-4 text-center">
                <span className="text-gray-500" style={{ fontSize: 14 }}>
                  Already have an account?
                </span>
                <button
                  type="button"
                  onClick={() => setShowRegister(false)}
                  className="ml-1 font-semibold text-primary-500 hover:text-primary-600 transition-colors bg-transparent border-none cursor-pointer"
                  style={{ fontSize: 14 }}
                >
                  Sign in
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  autoComplete?: string;
  error?: string | null;
  marginBottomClass?: string;
}) {
  const {
    id,
    label,
    value,
    onChange,
    placeholder,
    type = "text",
    required,
    maxLength,
    autoComplete,
    error,
    marginBottomClass = "mb-4",
  } = props;
  const isPassword = type === "password";
  const [reveal, setReveal] = useState(false);
  const inputType = isPassword ? (reveal ? "text" : "password") : type;
  return (
    <div className={`space-y-1.5 ${marginBottomClass}`}>
      <label htmlFor={id} className="block text-gray-700" style={{ fontSize: 14, fontWeight: 500 }}>
        {label}
        {required && <span className="text-error-500"> *</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full px-4 py-3 ${isPassword ? "pr-11" : ""} bg-white border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            aria-label={reveal ? "Hide password" : "Show password"}
            aria-pressed={reveal}
            tabIndex={-1}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
          >
            <i className={`fa-solid ${reveal ? "fa-eye-slash" : "fa-eye"}`} />
          </button>
        )}
      </div>
      {error && (
        <p className="text-error-500" style={{ fontSize: 12, letterSpacing: "0.02em" }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
