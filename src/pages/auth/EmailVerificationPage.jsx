import { ArrowRight, MailCheck } from "lucide-react";
import AuthPageFrame from "../../components/AuthPageFrame.jsx";

export default function EmailVerificationPage() {
  return (
    <AuthPageFrame
      title="One last little check"
      description="Email verification is not enabled yet. You can continue with the account created using your email and password."
    >
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20AD43]/10 text-[#09294B]">
        <MailCheck size={21} />
      </div>
      <span className="mb-2 block text-xs font-bold tracking-wide text-[#09294B] uppercase">
        Email verification
      </span>
      <h2 className="font-display text-2xl font-bold tracking-tight text-[#09294B]">
        You can continue to your workspace
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Verification emails aren’t configured for this workspace. Your account
        is still available, and you can sign in with your email and password.
      </p>
      <a
        className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#09294B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0e3966]"
        href="/login"
      >
        Continue to log in <ArrowRight size={16} />
      </a>
      <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        Need help?{" "}
        <a
          className="font-bold text-[#20AD43] hover:underline"
          href="mailto:support@getnudged.online?subject=Email%20verification"
        >
          Contact support
        </a>
      </div>
    </AuthPageFrame>
  );
}
