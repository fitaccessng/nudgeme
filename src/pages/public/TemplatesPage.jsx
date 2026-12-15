import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  LayoutTemplate,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import TemplateCard from "../../components/TemplateCard.jsx";
import { templates } from "../../data/templates.js";

export default function TemplatesPage({ onAuth }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const signup = () => onAuth && onAuth("register");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set((templates || []).map((t) => t.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (templates || []).filter((tpl) => {
      const matchesCategory =
        selectedCategory === "All" || tpl.category === selectedCategory;
      const matchesQuery =
        !q ||
        tpl.label?.toLowerCase().includes(q) ||
        tpl.category?.toLowerCase().includes(q) ||
        tpl.format?.toLowerCase().includes(q) ||
        tpl.fill?.headline?.toLowerCase().includes(q) ||
        tpl.fill?.body?.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const handleCopySnippet = async (template) => {
    const snippet = JSON.stringify(
      {
        id: template.id || template.label.toLowerCase().replace(/\s+/g, "-"),
        label: template.label,
        category: template.category,
        format: template.fill?.format || template.format,
        trigger: template.fill?.trigger || template.triggerLabel,
        emoji: template.emoji,
        font: template.font,
        palette: template.palette,
        fill: template.fill,
      },
      null,
      2
    );

    try {
      await navigator.clipboard.writeText(snippet);
      const key = template.id || template.label;
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <PublicLayout active="templates" onSignup={signup}>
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
          {/* Header Banner */}
          <section className="border-b border-slate-200/70 bg-white pt-14 pb-14 sm:pt-20 sm:pb-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="animate-slide-up mx-auto max-w-3xl text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#20AD43]/30 bg-[#20AD43]/10 px-3.5 py-1.5 text-xs font-semibold text-[#15803d]">
                  <LayoutTemplate size={14} /> Wake-up Call Template Library
                </div>

                <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#09294B] sm:text-5xl">
                  Start with a <span className="text-[#20AD43]">good idea.</span>
                </h1>

                <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                  Pick a thoughtful popup starting point, customize the copy,
                  trigger timing, and colors to fit your brand, and publish in
                  minutes.
                </p>

                {/* Filter & Search Bar */}
                <div className="mt-8 flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => {
                      const active = selectedCategory === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => setSelectedCategory(category)}
                          className={`min-h-[38px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                            active
                              ? "bg-[#09294B] text-white shadow-xs"
                              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-[#09294B]"
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search templates..."
                      aria-label="Search templates"
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white pr-4 pl-9 text-sm text-slate-800 placeholder-slate-400 focus:border-[#09294B] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Templates Grid */}
          <section className="py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {filteredTemplates.length === 0 ? (
                <div className="animate-slide-up rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <Sparkles
                    size={24}
                    className="mx-auto text-[#09294B] opacity-70"
                  />
                  <h2 className="mt-3 font-display text-lg font-bold text-[#09294B]">
                    No templates match that filter
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Try clearing your search or switching back to all categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("All");
                      setSearchQuery("");
                    }}
                    className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#09294B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0d3866]"
                  >
                    <RotateCcw size={14} /> Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                  {filteredTemplates.map((template, index) => {
                    const cardKey = template.id || template.label;
                    const isCopied = copiedId === cardKey;

                    return (
                      <div key={cardKey} className="animate-slide-up">
                        <TemplateCard
                          template={template}
                          actionLabel="Use this template"
                          onAction={signup}
                          animationDelay={Math.min(index * 70, 350)}
                          auxiliaryAction={
                            <button
                              type="button"
                              onClick={() => handleCopySnippet(template)}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                              title="Copy template config JSON"
                            >
                              {isCopied ? (
                                <>
                                  <Check size={12} className="text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  <span>JSON</span>
                                </>
                              )}
                            </button>
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Bottom Callout Banner */}
          <section className="px-4 pb-20 sm:px-6 lg:px-8">
            <div className="animate-slide-up mx-auto max-w-7xl rounded-3xl bg-[#09294B] px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-16">
              <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#FF9300]">
                Custom &amp; Ready-Made · Plans from $2/mo
              </span>
              <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Want to customize every detail?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-slate-300">
                Start with any template above and tailor triggers, fields, and
                styling in the Wake-up Call editor.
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
                  See pricing plans
                </a>
              </div>
            </div>
          </section>
        </main>
      </div>
    </PublicLayout>
  );
}