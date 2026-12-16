import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, UserRound } from "lucide-react";
import AuthPageFrame from "../../components/AuthPageFrame.jsx";
import GoogleSignInButton from "../../components/GoogleSignInButton.jsx";

export default function SignupPage({ onModeChange, onSubmit, busy = false }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthPageFrame
      title="Make every visit count"
      description="Create your free workspace and start building thoughtful popups in minutes."
    >
      <form onSubmit={onSubmit} className="space-y-5 lg:space-y-6">
        <div>
          <label htmlFor="signup-name" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Your name
          </label>
          <div className="relative">
            <UserRound size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Avery Lane"
              required
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-4 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
            />
          </div>
        </div>
        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Work email
          </label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-4 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
            />
          </div>
        </div>
        <div>
          <label htmlFor="signup-password" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Password
          </label>
          <div className="relative">
            <Lock size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              placeholder="At least 12 characters"
              required
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-12 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#09294B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09294B]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Use at least 12 characters.</p>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="mt-2 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3966] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[54px] lg:text-base"
        >
          {busy && <LoaderCircle size={18} className="animate-spin" />}
          <span>{busy ? "Creating your account..." : "Create free account"}</span>
          {!busy && <ArrowRight size={17} />}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 lg:my-7">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
      <GoogleSignInButton />

      <div className="mt-7 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-sm text-slate-600 lg:mt-8 lg:pt-6 lg:text-base">
        <span>Already have an account?</span>
        <button
          type="button"
          onClick={() => onModeChange?.("login")}
          className="font-bold text-[#20AD43] transition-colors hover:text-[#188c35] hover:underline"
        >
          Log in
        </button>
      </div>
    </AuthPageFrame>
  );
}
