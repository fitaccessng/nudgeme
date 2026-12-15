import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, LockKeyhole, LoaderCircle } from "lucide-react";
import AuthPageFrame from "../../components/AuthPageFrame.jsx";

export default function ResetPasswordPage({ onResetPassword, busy = false }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const token = new URLSearchParams(window.location.search).get("token") || "";

  async function submit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirmation = String(form.get("confirmPassword") || "");
    if (password !== confirmation) {
      setError("Those passwords don’t match. Please check and try again.");
      return;
    }

    try {
      await onResetPassword(token, password);
      setComplete(true);
    } catch (requestError) {
      setError(requestError.message || "That reset link couldn’t be used. Request a new one and try again.");
    }
  }

  return (
    <AuthPageFrame
      title="A fresh start"
      description="Choose a new password to get back to your campaigns and connected websites."
    >
      {complete ? (
        <div role="status" aria-live="polite">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20AD43]/10 text-[#09294B]">
            <LockKeyhole size={21} />
          </div>
          <span className="mb-2 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Password updated
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#09294B]">
            You’re ready to sign in
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your password has been changed. Sign in with your new password to
            return to your workspace.
          </p>
          <a
            className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0e3966]"
            href="/login"
          >
            Continue to log in <ArrowRight size={16} />
          </a>
        </div>
      ) : !token ? (
        <div>
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20AD43]/10 text-[#09294B]">
            <LockKeyhole size={21} />
          </div>
          <span className="mb-2 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Secure your account
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#09294B]">
            This reset link is incomplete
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Open the full link from your reset email, or request a fresh link.
            Reset links expire after 30 minutes and can only be used once.
          </p>
          <a
            className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0e3966]"
            href="/forgot-password"
          >
            Request a new reset link <ArrowRight size={16} />
          </a>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20AD43]/10 text-[#09294B]">
            <LockKeyhole size={21} />
          </div>
          <div>
            <label htmlFor="reset-password" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
              New password
            </label>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                placeholder="At least 12 characters"
                required
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-12 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#09294B]"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reset-confirm-password" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
              Confirm new password
            </label>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-confirm-password"
                name="confirmPassword"
                type={showConfirmation ? "text" : "password"}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                placeholder="Enter your new password again"
                required
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-12 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
              />
              <button
                type="button"
                onClick={() => setShowConfirmation((shown) => !shown)}
                aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}
                className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#09294B]"
              >
                {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0e3966] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {busy ? "Updating password..." : "Set new password"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </form>
      )}
    </AuthPageFrame>
  );
}
