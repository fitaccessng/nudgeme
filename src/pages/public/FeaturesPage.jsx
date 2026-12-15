import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  MousePointer2,
  Sliders,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";

const features = [
  {
    icon: MousePointer2,
    tag: "Behavioral Triggers",
    title: "Meet the exact moment",
    text: "Trigger nudges on exit intent, scroll depth, click, inactivity, or smart time delays—plus tune frequency caps and device rules so you never interrupt.",
    tone: "bg-[#09294B]/10 text-[#09294B]",
    highlight: "Exit intent · Scroll % · Time delay",
  },
  {
    icon: Sparkles,
    tag: "Visual Editor",
    title: "Make it feel native to your site",
    text: "Start from a proven template, pick from five popup formats, and customize fonts, colors, corner radius, and content blocks with zero code.",
    tone: "bg-[#20AD43]/15 text-[#20AD43]",
    highlight: "5 formats · Live visual editor",
  },
  {
    icon: Target,
    tag: "Audience Rules",
    title: "Reach the right visitors",
    text: "Target specific domains, URL paths, referral sources, and mobile vs. desktop visitors before publishing your nudge live.",
    tone: "bg-[#FF9300]/15 text-[#FF9300]",
    highlight: "URL rules · Device targeting",
  },
  {
    icon: BarChart3,
    tag: "Clear Analytics",
    title: "Measure real outcomes",
    text: "Track consented impressions, clicks, captured leads, and conversion rates across every connected site in plain, actionable numbers.",
    tone: "bg-[#09294B]/10 text-[#09294B]",
    highlight: "Impressions · CTR · Lead attribution",
  },
  {
    icon: Activity,
    tag: "A/B Experiments",
    title: "Compare variations effortlessly",
    text: "Duplicate any nudge to test headlines, offers, or timing—and compare visitor interactions side-by-side against your baseline.",
    tone: "bg-[#20AD43]/15 text-[#20AD43]",
    highlight: "Split testing · Winner insights",
  },
  {
    icon: Code2,
    tag: "Developer Ready",
    title: "Connect your existing tools",
    text: "Install one lightweight JavaScript snippet on any stack and stream consented lead events directly to secure HTTPS webhooks.",
    tone: "bg-[#FF9300]/15 text-[#FF9300]",
    highlight: "1-line script · HTTPS webhooks",
  },
];

const triggerTabs = [
  {
    id: "exit",
    label: "Exit Intent",
    metric: "Recovers up to 14% of abandoning carts",
    badge: "LEAVING SOON?",
    headline: "Wait—take 10% off before you go.",
    subtext: "Triggered only when cursor moves toward the browser bar.",
  },
  {
    id: "scroll",
    label: "50% Scroll Depth",
    metric: "3.1x higher email signup rate",
    badge: "ENJOYING THE READ?",
    headline: "Get weekly playbooks in your inbox.",
    subtext: "Triggered after a reader finishes half of your article.",
  },
  {
    id: "delay",
    label: "15s Smart Delay",
    metric: "Zero bounce-rate penalty",
    badge: "WELCOME GIFT",
    headline: "Unlock free shipping on your first order.",
    subtext: "Waits until visitors explore your storefront first.",
  },
];

export default function FeaturesPage({ onAuth }) {
  const [activeTrigger, setActiveTrigger] = useState(triggerTabs[0]);
  const signup = () => onAuth && onAuth("register");

  return (
    <PublicLayout active="features" onSignup={signup}>
      <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
        {/* Sliding Entrance Keyframes */}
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
          @keyframes slideInRight {
            0% {
              opacity: 0;
              transform: translateX(24px);
            }
            100% {
              opacity: 1;
              transform: translateX(0);
            }
          }
          .animate-slide-up {
            animation: slideUpFade 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
          }
          .animate-slide-right {
            animation: slideInRight 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
          }
        `}</style>

        <main>
          {/* Page Hero Header */}
          <section className="border-b border-slate-200/70 bg-white pt-14 pb-16 sm:pt-20 sm:pb-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="animate-slide-up mx-auto max-w-3xl text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#20AD43]/30 bg-[#20AD43]/10 px-3.5 py-1.5 text-xs font-semibold text-[#15803d]">
                  <Sliders size={14} /> Platform Capabilities
                </div>

                <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#09294B] sm:text-5xl">
                  Thoughtful popups built for{" "}
                  <span className="text-[#20AD43]">real conversions.</span>
                </h1>

                <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                  Everything you need to design, target, test, and measure
                  on-brand website nudges—without slowing down your site or
                  annoying your visitors.
                </p>

                <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={signup}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#20AD43] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1b9639] active:scale-[0.98]"
                  >
                    Start building with Nodgeme <ArrowRight size={17} />
                  </button>
                  <a
                    href="/templates"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-[#09294B] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50"
                  >
                    Explore templates
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* 6-Card Feature Bento Grid */}
          <section className="py-16 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {features.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      style={{ animationDelay: `${index * 80}ms` }}
                      className="animate-slide-up group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-slate-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${item.tone}`}
                          >
                            <Icon size={20} />
                          </div>
                          <span className="font-mono text-xs font-bold tracking-wider text-slate-400">
                            0{index + 1}
                          </span>
                        </div>

                        <span className="mt-6 inline-block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          {item.tag}
                        </span>
                        <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#09294B]">
                          {item.title}
                        </h2>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                          {item.text}
                        </p>
                      </div>

                      <div className="mt-6 border-t border-slate-100 pt-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#09294B]">
                          <Check size={14} className="text-[#20AD43]" />
                          {item.highlight}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Interactive Trigger Showcase */}
          <section className="pb-16 sm:pb-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="animate-slide-up overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10 lg:p-12">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                  {/* Left Controls */}
                  <div className="lg:col-span-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#20AD43]">
                      Smart Timing Controls
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#09294B] sm:text-3xl">
                      Test how Nodgeme adapts to visitor behavior.
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                      Switch between trigger rules to see how each nudge fires
                      only when visitor intent is highest.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2.5">
                      {triggerTabs.map((tab) => {
                        const isActive = activeTrigger.id === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTrigger(tab)}
                            className={`min-h-[42px] cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                              isActive
                                ? "bg-[#09294B] text-white shadow-sm"
                                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#20AD43]/10 px-4 py-2.5 text-xs font-semibold text-[#15803d]">
                      <Zap size={15} className="text-[#20AD43]" />
                      {activeTrigger.metric}
                    </div>
                  </div>

                  {/* Right Live Preview Card */}
                  <div className="lg:col-span-6">
                    <div
                      key={activeTrigger.id}
                      className="animate-slide-right rounded-2xl bg-[#09294B] p-6 text-white shadow-xl sm:p-8"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FF9300]/20 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#FF9300]">
                          <Zap size={12} /> {activeTrigger.badge}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          Rule: {activeTrigger.label}
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-2xl font-bold leading-snug">
                        {activeTrigger.headline}
                      </h3>
                      <p className="mt-2 text-sm text-slate-300">
                        {activeTrigger.subtext}
                      </p>

                      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                        <div className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-slate-300">
                          visitor@domain.com
                        </div>
                        <button
                          type="button"
                          onClick={signup}
                          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#20AD43] px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-[#1b9639]"
                        >
                          Try This Trigger <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Conversion CTA */}
          <section className="px-4 pb-20 sm:px-6 lg:px-8">
            <div className="animate-slide-up mx-auto max-w-7xl rounded-3xl bg-[#09294B] px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-16">
              <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#FF9300]">
                2-Minute Setup · Plans from $2/mo
              </span>
              <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to turn more visitors into subscribers and buyers?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-slate-300">
                Create your first Nodgeme popup in minutes and connect it to
                your website with a single snippet.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                <button
                  type="button"
                  onClick={signup}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#20AD43] px-7 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1b9639] active:scale-[0.98]"
                >
                  Create your account <ArrowRight size={17} />
                </button>
                <a
                  href="/#pricing"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Compare pricing plans
                </a>
              </div>
            </div>
          </section>
        </main>
      </div>
    </PublicLayout>
  );
}