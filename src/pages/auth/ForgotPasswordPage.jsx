import React, { useState } from "react";
import { ArrowRight, LoaderCircle, Mail } from "lucide-react";
import AuthPageFrame from "../../components/AuthPageFrame.jsx";

export default function ForgotPasswordPage({ onRequestReset, busy = false }) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await onRequestReset(form.get("email"));
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message || "We couldn’t send reset instructions. Please try again.");
    }
  }

  return (
    <AuthPageFrame
      title="Find your way back"
      description="Enter the email address linked to your workspace and we’ll send password reset instructions."
    >
      {submitted ? (
        <div role="status" aria-live="polite">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20AD43]/10 text-[#09294B]">
            <Mail size={21} />
          </div>
          <span className="mb-2 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
            Check your inbox
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#09294B]">
            Reset instructions are on their way
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            If an account exists for that email, you’ll receive a link to reset
            your password. The link expires for your security.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
                Work email
              </label>
              <div className="relative">
                <Mail size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  required
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-4 pl-11 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#09294B] focus:bg-white focus:ring-3 focus:ring-[#09294B]/10 focus:outline-none lg:min-h-[54px] lg:text-base"
                />
              </div>
            </div>
            {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0e3966] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <LoaderCircle size={18} className="animate-spin" /> : null}
              {busy ? "Sending instructions..." : "Send reset link"}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>
          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Need help?{" "}
            <a className="font-bold text-[#20AD43] hover:underline" href="mailto:support@getnudged.online?subject=Account%20access">
              Contact support
            </a>
          </div>
        </>
      )}
      <div className="mt-5 text-center text-sm text-slate-600">
        Remember your password?{" "}
        <a className="font-bold text-[#20AD43] hover:underline" href="/login">Back to log in</a>
      </div>
    </AuthPageFrame>
  );
}
