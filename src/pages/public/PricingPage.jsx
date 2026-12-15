import React from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Mail,
  Sparkles,
} from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";

const plans = [
  {
    id: "starter",
    name: "Starter",
    price: "Bachs-set",
    period: "",
    badge: null,
    description: "Clean on-site nudges for personal sites and new stores.",
    features: [
      "1 active website",
      "All five popup & nudge formats",
      "Ready-to-use templates",
      "Consent-based lead capture",
      "Price set in your billing account",
    ],
    cta: "Choose Starter",
    featured: false,
    tone: "navy",
  },
  {
    id: "pro",
    name: "Pro",
    price: "Bachs-set",
    period: "",
    badge: "Most Popular",
    description: "Built for growing websites converting visitors every day.",
    features: [
      "Up to 3 websites",
      "Exit-intent, scroll & delay triggers",
      "Campaign variants & A/B testing",
      "Real-time campaign analytics",
      "Price set in your billing account",
    ],
    cta: "Choose Pro",
    featured: true,
    tone: "emerald",
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: "Bachs-set",
    period: "one time",
    badge: "Full Toolkit",
    description: "For teams that prefer one payment over a recurring subscription.",
    features: [
      "One-time payment",
      "No recurring subscription",
      "Use current platform features",
      "Price set in your billing account",
    ],
    cta: "Get lifetime access",
    featured: false,
    tone: "orange",
  },
];

export default function PricingPage({ onAuth, onCheckout, busy = false, planAvailability = {} }) {
  const handleSelectPlan = (planId) => {
    if (onCheckout) {
      onCheckout(planId);
    } else if (onAuth) {
      onAuth("register");
    }
  };

  const handleAgencyContact = () => {
    window.location.href =
      "mailto:support@nodgeme.app?subject=Nodgeme%20Agency%20Plan";
  };

  return (
    <PublicLayout
      active="pricing"
      onSignup={() => onAuth && onAuth("register")}
    >
      <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
        {/* Sliding Animations */}
        <style>{`
          @keyframes slideUpFade {
            0% {
              opacity: 0;
              transform: translateY(22px);
            }
            100% {
              opacity: 1;
              transform: translateY(0);
            }
          }
          .animate-slide-up {
            animation: slideUpFade 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
          }
        `}</style>

        <main>
          {/* Header Section */}
          <section className="border-b border-slate-200/70 bg-white pt-14 pb-16 sm:pt-20 sm:pb-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="animate-slide-up mx-auto max-w-3xl text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#20AD43]/30 bg-[#20AD43]/10 px-3.5 py-1.5 text-xs font-semibold text-[#15803d]">
                  <CreditCard size={14} /> Nodgeme Pricing · Monthly Plans
                </div>

                <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#09294B] sm:text-5xl">
                  Simple by design.{" "}
                  <span className="text-[#20AD43]">Clear from $2/mo.</span>
                </h1>

                <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                  Pick the plan that matches your site traffic and workflow.
                  Billed monthly with straightforward upgrade and cancellation.
                </p>
              </div>
            </div>
          </section>

          {/* 3-Column Pricing Grid ($2, $5, $15) */}
          <section className="py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                {plans.map((plan, index) => {
                  const checkoutReady = planAvailability[plan.id] === true;
                  return (
                    <article
                  key={plan.id}
                  style={{ animationDelay: `${index * 90}ms` }}
                  className={`animate-slide-up relative flex flex-col justify-between rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1.5 ${
                    plan.featured
                      ? "border-2 border-[#20AD43] bg-[#09294B] text-white shadow-xl"
                      : "border border-slate-200/90 bg-white text-slate-900 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`font-display text-xl font-bold ${
                          plan.featured ? "text-white" : "text-[#09294B]"
                        }`}
                      >
                        {plan.name}
                      </h2>
                      {plan.badge && (
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wide uppercase ${
                            plan.featured
                              ? "bg-[#20AD43] text-white"
                              : "bg-[#FF9300]/15 text-[#b45309]"
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span
                        className={`font-display text-4xl font-extrabold tracking-tight sm:text-5xl ${
                          plan.featured ? "text-white" : "text-[#09294B]"
                        }`}
                      >
                        {plan.price}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          plan.featured ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {plan.period}
                      </span>
                    </div>

                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        plan.featured ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {plan.description}
                    </p>

                    <ul
                      className={`mt-6 space-y-3 border-t pt-6 text-sm ${
                        plan.featured
                          ? "border-white/15 text-slate-200"
                          : "border-slate-100 text-slate-700"
                      }`}
                    >
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            size={17}
                            className="mt-0.5 shrink-0 text-[#20AD43]"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={busy || !checkoutReady}
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`mt-8 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-xs transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                      plan.featured
                        ? "bg-[#20AD43] text-white hover:bg-[#1b9639]"
                        : "bg-[#09294B] text-white hover:bg-[#0d3866]"
                    }`}
                  >
                    <span>{!checkoutReady ? "Bachs not configured" : busy ? "Processing..." : plan.cta}</span>
                    {checkoutReady && <ArrowRight size={16} />}
                  </button>
                    </article>
                  );
                })}
              </div>

              {/* Multi-Brand / Agency Card */}
              <div
                style={{ animationDelay: "280ms" }}
                className="animate-slide-up mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
              >
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-[#09294B]/8 px-3 py-1 text-xs font-bold text-[#09294B]">
                      <Building2 size={14} /> AGENCY &amp; MULTI-BRAND
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-bold text-[#09294B]">
                      Managing multiple client sites or custom workflows?
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      Tailored setups, custom onboarding, and multi-site
                      coordination for teams running campaigns across several
                      domains.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAgencyContact}
                    className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-[#09294B] transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50"
                  >
                    <Mail size={16} />
                    <span>Contact us</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Callout Banner */}
          <section className="px-4 pb-20 sm:px-6 lg:px-8">
            <div className="animate-slide-up mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-[#09294B] px-6 py-10 text-white shadow-lg sm:flex-row sm:items-center sm:px-12 sm:py-12">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#FF9300]">
                  <Sparkles size={13} /> QUESTIONS ABOUT PLANS?
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                  We&apos;ll help you find the right fit.
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Not sure whether $2, $5, or $15 fits your traffic? Reach out
                  and we&apos;ll guide you.
                </p>
              </div>

              <a
                href="mailto:support@nodgeme.app?subject=Nodgeme%20Plans"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#20AD43] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1b9639]"
              >
                <span>Talk to us</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </section>
        </main>
      </div>
    </PublicLayout>
  );
}