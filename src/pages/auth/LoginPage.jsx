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

export default function LoginPage({
  onModeChange,
  onSubmit,
  onGoogleSignIn,
  busy = false,
}) {
  const [showPassword, setShowPassword] = useState(false);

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
          <a
            href="/"
            className="inline-flex items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 font-display text-base font-extrabold text-white backdrop-blur-xs lg:h-10 lg:w-10 lg:text-lg">
              w<span className="text-[#20AD43]">.</span>
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-white lg:text-2xl">
              wake-up call
            </span>
          </a>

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
            Wake-up Call<span className="text-[#20AD43]">.</span>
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

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={busy}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[54px] lg:text-base"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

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