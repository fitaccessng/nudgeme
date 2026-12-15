import { ArrowRight, Clock, Sparkles } from "lucide-react";

const fontFamilies = {
  serif: 'Georgia, "Times New Roman", serif',
  rounded: '"Trebuchet MS", "Arial Rounded MT Bold", sans-serif',
  sans: '"Inter", system-ui, sans-serif',
  mono: '"DM Mono", "Courier New", monospace',
};

export default function TemplateCard({
  template,
  actionLabel,
  onAction,
  auxiliaryAction,
  animationDelay = 0,
}) {
  const Icon = template.icon || Sparkles;
  const palette = template.palette || {
    canvas: "#fff8e7",
    surface: "#fffaf0",
    ink: "#352d27",
    accent: "#d97745",
    soft: "#f7d8bd",
  };
  const fontFamily = fontFamilies[template.font] || fontFamilies.sans;
  const format = template.fill?.format || template.format || "modal";
  const trigger = template.triggerLabel || template.fill?.trigger || "On page load";

  return (
    <article
      className="group flex flex-col rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5"
      style={{ animationDelay: `${animationDelay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold"
          style={{ backgroundColor: palette.soft, color: palette.ink }}
        >
          <Icon size={14} />
          {template.category || "Template"}
        </div>
        {auxiliaryAction}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
        <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold capitalize text-slate-700">
          {format.replaceAll("-", " ")}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock size={12} />
          {trigger.replaceAll("-", " ")}
        </span>
      </div>

      <div
        className="relative mt-4 flex min-h-[230px] flex-1 items-center justify-center overflow-hidden rounded-2xl p-4 sm:min-h-[248px]"
        style={{ backgroundColor: palette.canvas }}
      >
        <span
          aria-hidden="true"
          className="absolute -right-7 -top-10 h-32 w-32 rounded-full opacity-50 blur-2xl"
          style={{ backgroundColor: palette.soft }}
        />
        <div
          className="relative w-full max-w-[290px] rounded-[18px] px-5 pb-5 pt-4 shadow-[0_12px_30px_rgba(27,30,40,0.12)] transition duration-300 group-hover:scale-[1.015]"
          style={{
            backgroundColor: palette.surface,
            color: palette.ink,
            fontFamily,
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.17em] opacity-60">
              A little note
            </span>
            <span className="text-xs opacity-50" aria-hidden="true">×</span>
          </div>
          <div
            className="mb-3 grid h-11 w-11 place-items-center rounded-2xl text-[23px]"
            style={{ backgroundColor: palette.soft }}
            aria-hidden="true"
          >
            {template.emoji || "✨"}
          </div>
          <h2
            className="text-[20px] font-bold leading-[1.13] tracking-[-0.035em]"
            style={{ fontFamily }}
          >
            {template.fill?.headline}
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed opacity-75">
            {template.fill?.body}
          </p>
          {template.fill?.formEnabled && (
            <div className="mt-3 rounded-lg border border-current/15 bg-white/70 px-3 py-2 text-[10px] opacity-50">
              you@example.com
            </div>
          )}
          {template.fill?.interaction?.options?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {template.fill.interaction.options.slice(0, 3).map((option) => (
                <span
                  key={option}
                  className="rounded-full border border-current/15 px-2 py-1 text-[9px]"
                >
                  {option}
                </span>
              ))}
            </div>
          )}
          <div
            className="mt-4 flex min-h-9 items-center justify-center rounded-lg px-3 text-center text-[11px] font-bold text-white"
            style={{ backgroundColor: palette.accent }}
          >
            {template.fill?.buttonText}
            <ArrowRight className="ml-1.5" size={12} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-display text-sm font-bold text-slate-900">
            {template.label}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {template.font} typography · {template.fill?.formEnabled ? "Lead capture" : "Engagement"}
          </p>
        </div>
        <span
          className="h-3 w-3 shrink-0 rounded-full ring-4 ring-white"
          style={{ backgroundColor: palette.accent }}
          title="Template accent color"
        />
      </div>

      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.99]"
      >
        {actionLabel}
        <ArrowRight size={15} />
      </button>
    </article>
  );
}
