import React, { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Menu,
  MousePointer2,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from "lucide-react";

function FeatureCard({ icon: Icon, index, title, text, accentClass, delay }) {
  return (
    <article
      style={{ animationDelay: delay }}
      className="animate-slide-up group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-md"
    >
      <div>
        <div className="mb-6 flex items-center justify-between">
          <span className="font-mono text-xs font-semibold tracking-wider text-slate-400">
            STEP {index}
          </span>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${accentClass}`}
          >
            <Icon size={20} />
          </div>
        </div>
        <h3 className="font-display text-xl font-bold tracking-tight text-[#09294B]">
          {title}
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{text}</p>
      </div>
    </article>
  );
}

function PricingTier({
  name,
  price,
  period = "/mo",
  description,
  features,
  cta,
  onClick,
  featured = false,
  busy = false,
  checkoutReady = false,
  delay,
}) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`animate-slide-up relative flex flex-col justify-between rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1.5 ${
        featured
          ? "border-2 border-[#20AD43] bg-[#09294B] text-white shadow-xl"
          : "border border-slate-200/90 bg-white text-slate-900 shadow-sm hover:shadow-md"
      }`}
    >
      {featured && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#20AD43] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
          Most Popular
        </span>
      )}

      <div>
        <h3
          className={`font-display text-lg font-bold ${
            featured ? "text-white" : "text-[#09294B]"
          }`}
        >
          {name}
        </h3>
        <div className="mt-4 flex items-baseline gap-1">
          <span
            className={`font-display text-4xl font-extrabold tracking-tight ${
              featured ? "text-white" : "text-[#09294B]"
            }`}
          >
            {price}
          </span>
          <span
            className={`text-sm font-medium ${
              featured ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {period}
          </span>
        </div>
        <p
          className={`mt-3 text-sm leading-relaxed ${
            featured ? "text-slate-300" : "text-slate-600"
          }`}
        >
          {description}
        </p>

        <ul className="mt-6 space-y-3 border-t border-slate-200/20 pt-6 text-sm">
          {features.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <Check
                size={17}
                className={`mt-0.5 shrink-0 ${
                  featured ? "text-[#20AD43]" : "text-[#20AD43]"
                }`}
              />
              <span className={featured ? "text-slate-200" : "text-slate-700"}>
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        disabled={busy || !checkoutReady}
        onClick={onClick}
        className={`mt-8 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-sm transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
          featured
            ? "bg-[#20AD43] text-white hover:bg-[#1b9639]"
            : "bg-[#09294B] text-white hover:bg-[#0d3866]"
        }`}
      >
        {!checkoutReady ? "Bachs not configured" : busy ? "Processing..." : cta}
        {!checkoutReady ? null : <ArrowRight size={16} />}
      </button>
    </div>
  );
}

export default function HomePage({ onAuth, onCheckout, busy = false, planAvailability = {} }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);

  const signup = () => onAuth && onAuth("register");
  const handlePlanSelect = (planId) => {
    if (onCheckout) {
      onCheckout(planId);
    } else if (onAuth) {
      onAuth("register");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
      {/* Keyframe Sliding Animations */}
      <style>{`
        @keyframes slideUpFade {
          0% {
            opacity: 0;
            transform: translateY(24px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes slideInRight {
          0% {
            opacity: 0;
            transform: translateX(32px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes slideDownDrawer {
          0% {
            opacity: 0;
            transform: translateY(-10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .animate-slide-right {
          animation: slideInRight 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .animate-drawer {
          animation: slideDownDrawer 0.25s ease-out both;
        }
      `}</style>

      {/* Sticky Glassmorphic Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="/"
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#09294B] font-display text-lg font-extrabold text-white shadow-sm">
              n<span className="text-[#20AD43]">.</span>
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#09294B]">
              nodgeme
            </span>
          </a>

          {/* Desktop Links */}
          <nav
            className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex"
            aria-label="Main navigation"
          >
            <a
              href="/features"
              className="transition-colors hover:text-[#09294B]"
            >
              Features
            </a>
            <a
              href="/templates"
              className="transition-colors hover:text-[#09294B]"
            >
              Templates
            </a>
            <a
              href="/integrations"
              className="transition-colors hover:text-[#09294B]"
            >
              Integrations
            </a>
            <a
              href="#pricing"
              className="transition-colors hover:text-[#09294B]"
            >
              Pricing
            </a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 md:flex">
            <a
              href="/login"
              className="inline-flex min-h-[40px] items-center rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#09294B]"
            >
              Log in
            </a>
            <button
              type="button"
              onClick={signup}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#09294B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0d3866] active:scale-[0.98]"
            >
              Get started <ArrowRight size={15} />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="animate-drawer border-t border-slate-200 bg-white px-4 py-5 md:hidden">
            <nav className="flex flex-col space-y-3 text-base font-medium text-slate-700">
              <a href="/features" className="py-1.5">
                Features
              </a>
              <a href="/templates" className="py-1.5">
                Templates
              </a>
              <a href="/integrations" className="py-1.5">
                Integrations
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5"
              >
                Pricing
              </a>
            </nav>
            <div className="mt-5 flex flex-col gap-2.5 border-t border-slate-100 pt-4">
              <a
                href="/login"
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
              >
                Log in
              </a>
              <button
                type="button"
                onClick={signup}
                className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#09294B] text-sm font-semibold text-white"
              >
                Get started <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          {/* Left Column: Sliding Entrance */}
          <div className="animate-slide-up lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#20AD43]/30 bg-[#20AD43]/10 px-3.5 py-1.5 text-xs font-semibold text-[#15803d]">
              <span className="h-2 w-2 rounded-full bg-[#20AD43]" />
              Smart Website Popups &amp; On-Site Nudges
            </div>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#09294B] sm:text-5xl lg:text-[3.4rem]">
              Turn website visitors into customers{" "}
              <span className="text-[#20AD43]">without annoying them.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              <strong className="font-semibold text-slate-800">Nodgeme</strong>{" "}
              helps you launch clean, behavior-triggered popups in minutes.
              Capture emails, offer timely discounts, and reduce cart
              abandonment—with zero coding required.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={signup}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#20AD43] px-6 py-3 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1b9639] active:scale-[0.98]"
              >
                Create your first nudge <ArrowRight size={18} />
              </button>
              <a
                href="#pricing"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#09294B] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50"
              >
                View plans from $2/mo
              </a>
            </div>

            {/* Clear Benefit Bullets */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-[#20AD43]" /> Starts at $2/mo
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-[#20AD43]" /> 2-minute setup
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-[#20AD43]" /> Works on any
                website
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Live Product Demo */}
          <div
            style={{ animationDelay: "120ms" }}
            className="animate-slide-right lg:col-span-6"
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Top Live Status Pill */}
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#20AD43]" />
                  Interactive Preview · Your Website
                </span>
                {popupDismissed && (
                  <button
                    type="button"
                    onClick={() => setPopupDismissed(false)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#09294B] underline hover:text-[#20AD43]"
                  >
                    <RotateCcw size={12} /> Replay Nudge
                  </button>
                )}
              </div>

              {/* Simulated Storefront Browser Frame */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl">
                {/* Browser Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  </div>
                  <div className="rounded-md bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-xs">
                    thegoodkind.co
                  </div>
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    Bag (1)
                  </span>
                </div>

                {/* Mock Store Content */}
                <div className="relative p-6 sm:p-8">
                  <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-slate-400">
                    <span className="text-[#09294B]">THE GOOD KIND</span>
                    <span>NEW IN · SHOP · STORY</span>
                  </div>

                  <div className="mt-6 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200/70 p-6 sm:p-8">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                      Spring Collection
                    </span>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#09294B]">
                      Everyday essentials, made to last.
                    </h2>
                    <p className="mt-2 max-w-xs text-xs text-slate-600">
                      Thoughtfully crafted goods for slower mornings and calmer
                      workspaces.
                    </p>
                    <div className="mt-4 inline-block rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#09294B] shadow-xs">
                      Browse Catalog →
                    </div>
                  </div>

                  {/* Active Nodgeme Popup Card Overlay with Sliding Entrance */}
                  {!popupDismissed && (
                    <div className="animate-slide-up mt-4 rounded-2xl border border-[#09294B]/10 bg-[#09294B] p-5 text-white shadow-2xl sm:absolute sm:right-6 sm:bottom-6 sm:mt-0 sm:w-80">
                      <div className="flex items-start justify-between">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FF9300]/20 px-2 py-0.5 text-[11px] font-bold text-[#FF9300]">
                          <Zap size={12} /> WELCOME GIFT
                        </span>
                        <button
                          type="button"
                          onClick={() => setPopupDismissed(true)}
                          aria-label="Close preview popup"
                          className="cursor-pointer rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <X size={15} />
                        </button>
                      </div>

                      <h3 className="mt-3 font-display text-lg font-bold leading-snug">
                        Take 10% off your first order.
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        Join 12,000+ subscribers for early access and a welcome
                        code.
                      </p>

                      <div className="mt-3.5 space-y-2">
                        <div className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-slate-300">
                          you@example.com
                        </div>
                        <button
                          type="button"
                          onClick={signup}
                          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#20AD43] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1b9639]"
                        >
                          Unlock My 10% Off <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Floating Conversion Confirmation Badge */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#20AD43]/15 text-[#20AD43]">
                    <Check size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#09294B]">
                      Triggered after 15s of browsing
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Non-intrusive timing increases signups by 3.2x
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-600">
                  Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Compatibility Bar */}
      <section className="border-y border-slate-200/70 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Works seamlessly with your existing stack
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-base font-bold text-slate-600 sm:gap-12 sm:text-lg">
            <span>Shopify</span>
            <span>Webflow</span>
            <span>WordPress</span>
            <span>Wix</span>
            <span>Custom HTML / React</span>
          </div>
        </div>
      </section>

      {/* How It Works / Core Value Section */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="animate-slide-up max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#20AD43]">
              How Nodgeme Works
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#09294B] sm:text-4xl">
              Helpful nudges, never annoying interruptions.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Most popups block visitors the millisecond they arrive. Nodgeme
              waits for the right signal—like scroll depth or exit intent—so
              your message feels genuinely useful.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <FeatureCard
              icon={MousePointer2}
              index="01"
              delay="0ms"
              title="Trigger at the right moment"
              text="Show nudges based on exit intent, scroll depth, or time on page—never before a visitor reads your headline."
              accentClass="bg-[#09294B]/10 text-[#09294B]"
            />
            <FeatureCard
              icon={Sparkles}
              index="02"
              delay="120ms"
              title="Match your brand effortlessly"
              text="Pick a clean template and customize fonts, colors, and corner radius to look native to your site."
              accentClass="bg-[#20AD43]/15 text-[#20AD43]"
            />
            <FeatureCard
              icon={BarChart3}
              index="03"
              delay="240ms"
              title="Measure real conversions"
              text="See impressions, clicks, and captured leads in plain English—and A/B test headlines with one click."
              accentClass="bg-[#FF9300]/15 text-[#FF9300]"
            />
          </div>
        </div>
      </section>

      {/* Templates Callout Banner */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="animate-slide-up mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#09294B] px-6 py-12 text-white shadow-lg sm:px-12 sm:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#FF9300]">
                Ready-to-Use Templates
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Skip the blank canvas. Launch in 2 minutes.
              </h2>
              <p className="mt-3 max-w-xl text-base text-slate-300">
                Choose from high-converting welcome offers, exit-intent cart
                savers, newsletter signups, and announcement bars.
              </p>
              <div className="mt-7">
                <a style={{ color: "black" }}
                  href="/templates"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-black transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-100"
                >
                  Browse all templates <ArrowRight size={16} />
                </a>
              </div>
            </div>

            {/* Template Cards Preview */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#20AD43]">
                  Welcome Offer
                </span>
                <p className="mt-2 font-display text-lg font-bold">
                  10% off your first order
                </p>
                <div className="mt-4 inline-block rounded-md bg-white/15 px-2.5 py-1 font-mono text-xs">
                  CODE: HELLO10
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF9300]">
                  Exit Intent
                </span>
                <p className="mt-2 font-display text-lg font-bold">
                  Leaving so soon?
                </p>
                <p className="mt-2 text-xs text-slate-300">
                  Save your cart and get free shipping today.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section ($2, $5, $15) */}
      <section id="pricing" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="animate-slide-up mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#20AD43]">
              Simple, Transparent Pricing
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#09294B] sm:text-4xl">
              Pick a plan that fits your traffic.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Checkout is handled by Bachs. Subscription cadence and pricing
              are configured with each product.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            <PricingTier
              name="Starter"
              price="Bachs-set"
              period=""
              description="Essential nudges for personal sites and new stores."
              features={[
                "1 active website",
                "All five popup & nudge formats",
                "Ready-to-use templates",
                "Consent-based lead capture",
              ]}
              onClick={() => handlePlanSelect("starter")}
              cta="Choose Starter"
              busy={busy}
              checkoutReady={planAvailability.starter === true}
              delay="0ms"
            />
            <PricingTier
              name="Pro"
              price="Bachs-set"
              period=""
              description="For growing brands optimizing conversions every day."
              features={[
                "Up to 3 websites",
                "Exit-intent & scroll triggers",
                "A/B split testing",
                "Real-time campaign analytics",
              ]}
              onClick={() => handlePlanSelect("pro")}
              cta="Choose Pro"
              featured
              busy={busy}
              checkoutReady={planAvailability.pro === true}
              delay="120ms"
            />
            <PricingTier
              name="Lifetime"
              price="Bachs-set"
              period=""
              description="A one-time purchase configured for teams that prefer no recurring subscription."
              features={[
                "One-time payment",
                "No recurring subscription",
                "Use current platform features",
                "Price set in your billing account",
              ]}
              onClick={() => handlePlanSelect("lifetime")}
              cta="Get lifetime access"
              busy={busy}
              checkoutReady={planAvailability.lifetime === true}
              delay="240ms"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <a href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#09294B] font-display text-base font-extrabold text-white">
              n<span className="text-[#20AD43]">.</span>
            </span>
            <span className="font-display text-lg font-extrabold text-[#09294B]">
              nodgeme
            </span>
          </a>

          <nav
            className="flex flex-wrap justify-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Company pages"
          >
            <a href="/about" className="hover:text-[#09294B]">
              About
            </a>
            <a href="/docs" className="hover:text-[#09294B]">
              Documentation
            </a>
            <a href="/faq" className="hover:text-[#09294B]">
              FAQ
            </a>
            <a href="/contact" className="hover:text-[#09294B]">
              Contact
            </a>
          </nav>

          <span className="text-xs text-slate-500">
            © 2026 Nodgeme. All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}