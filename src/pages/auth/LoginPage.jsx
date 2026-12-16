import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import BrandLogo from "../../components/BrandLogo.jsx";
import GoogleSignInButton from "../../components/GoogleSignInButton.jsx";

export default function LoginPage({
  onModeChange,
  onSubmit,
  busy = false,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const googleIssue = new URLSearchParams(window.location.search).get("google");
  const googleError = {
    failed: "Google sign-in could not be completed. Please try again.",
    unavailable: "Google sign-in is not configured yet. Please use your email and password.",
  }[googleIssue];

  return (
    <div className="relative flex min-h-screen flex-col bg-[#09294B] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
      <style>{`
        @keyframes sheetSlideUp {
          0% {
            opacity: 0;
            transform: translateY(24px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-sheet-in {
          animation: sheetSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Full-Bleed Top Background Pattern & Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[55vh] overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "radial-gradient(#ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -top-24 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-[#20AD43]/15 blur-3xl lg:h-96 lg:w-[48rem]" />
      </div>

      {/* Top half: product navigation and sign-in message */}
      <header className="relative z-10 flex flex-col justify-between px-6 pt-5 pb-12 text-white sm:px-10 sm:pb-16 lg:px-16 lg:pt-8 lg:pb-20">
        {/* Top Navigation Bar */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <BrandLogo className="auth-brand" />

          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white/90 backdrop-blur-xs transition-colors hover:bg-white/20 hover:text-white lg:px-5 lg:py-2.5 lg:text-sm"
          >
            <ArrowLeft size={15} />
            <span>Back to home</span>
          </a>
        </div>

        {/* Center sign-in headline */}
        <div className="mx-auto mt-10 mb-2 max-w-2xl text-center sm:mt-14 lg:mt-16">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Getnudged<span className="text-[#20AD43]">.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base lg:max-w-lg lg:text-lg">
            Sign in to craft popups, manage active nudges, and check
            conversion performance.
          </p>
        </div>
      </header>

      {/* Bottom Half: Full-Width, Top-Curved White Sheet */}
      <main className="animate-sheet-in relative z-10 flex flex-1 flex-col justify-between rounded-t-[2.25rem] bg-white px-6 pt-9 pb-8 shadow-[0_-12px_45px_rgba(0,0,0,0.22)] sm:rounded-t-[3rem] sm:px-10 sm:pt-12 lg:rounded-t-[3.75rem] lg:px-16 lg:pt-16 lg:pb-12">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          <form onSubmit={onSubmit} className="space-y-5 lg:space-y-6">
            {/* Email Input */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase"
              >
                Work email
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  required
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-4 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
                />
              </div>
            </div>

            {/* Password Input with Show/Hide Toggle */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold tracking-wide text-[#09294B] uppercase"
                >
                  Password
                </label>
                <a
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#09294B] transition-colors hover:text-[#20AD43] lg:text-sm"
                >
                  Forgot password?
                </a>
              </div>

              <div className="relative">
                <Lock
                  size={18}
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  minLength={12}
                  placeholder="At least 12 characters"
                  required
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-12 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#09294B]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Primary Submit Action */}
            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3966] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[54px] lg:text-base"
            >
              {busy ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Log in</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 lg:my-7">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              or
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <GoogleSignInButton />
          {googleError && <p role="alert" className="mt-3 text-center text-sm text-rose-700">{googleError}</p>}

          {/* Account Creation Link */}
          <div className="mt-7 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-sm text-slate-600 lg:mt-8 lg:pt-6 lg:text-base">
            <span>Don&apos;t have an account?</span>
            <button
              type="button"
              onClick={() => onModeChange && onModeChange("register")}
              className="cursor-pointer font-bold text-[#20AD43] transition-colors hover:text-[#188c35] hover:underline"
            >
              Create free account
            </button>
          </div>
        </div>

        {/* Bottom Consent Note */}
        <p className="mx-auto mt-10 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldCheck size={15} className="shrink-0 text-[#20AD43]" />
          <span>
            Consent-first visitor engagement. Your workspace data stays
            encrypted.
          </span>
        </p>
      </main>
    </div>
  );
}