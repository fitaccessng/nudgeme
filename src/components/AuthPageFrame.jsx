import { ArrowLeft } from "lucide-react";

export default function AuthPageFrame({ title, description, children }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#09294B] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[55vh] overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -top-24 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-[#20AD43]/15 blur-3xl lg:h-96 lg:w-[48rem]" />
      </div>

      <header className="relative z-10 flex flex-col justify-between px-6 pt-5 pb-12 text-white sm:px-10 sm:pb-16 lg:px-16 lg:pt-8 lg:pb-20">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <a href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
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

        <div className="mx-auto mt-10 mb-2 max-w-2xl text-center sm:mt-14 lg:mt-16">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {title}<span className="text-[#20AD43]">.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base lg:max-w-lg lg:text-lg">
            {description}
          </p>
        </div>
      </header>

      <main className="animate-sheet-in relative z-10 flex flex-1 flex-col justify-between rounded-t-[2.25rem] bg-white px-6 pt-9 pb-8 shadow-[0_-12px_45px_rgba(0,0,0,0.22)] sm:rounded-t-[3rem] sm:px-10 sm:pt-12 lg:rounded-t-[3.75rem] lg:px-16 lg:pt-16 lg:pb-12">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">{children}</div>
        <p className="mx-auto mt-10 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <span className="text-[#20AD43]" aria-hidden="true">✳</span>
          <span>Consent-first engagement. Your workspace data stays encrypted.</span>
        </p>
      </main>
      <style>{`
        @keyframes sheetSlideUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-sheet-in {
          animation: sheetSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-sheet-in { animation: none; }
        }
      `}</style>
    </div>
  );
}
