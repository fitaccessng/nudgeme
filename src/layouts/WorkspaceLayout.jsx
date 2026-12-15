import React from "react";
import {
  Bell,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { adminPages } from "../routes.js";

function NavigationButton({ item, active, onClick }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
        active
          ? "bg-[#20AD43] text-white shadow-xs"
          : "text-slate-300 hover:bg-white/8 hover:text-white"
      }`}
    >
      <Icon
        size={17}
        strokeWidth={1.9}
        className={
          active
            ? "shrink-0 text-white"
            : "shrink-0 text-slate-400 transition-colors group-hover:text-[#4ade80]"
        }
      />
      <span className="truncate">{item.label}</span>
    </button>
  );
}

function NavSection({ caption, items, page, onPage, secondary = false }) {
  if (!items?.length) return null;

  return (
    <div className={secondary ? "mt-5" : "mt-4"}>
      <p className="mb-1.5 px-3.5 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
        {caption}
      </p>
      <nav className="space-y-1" aria-label={caption}>
        {items.map((item) => (
          <NavigationButton
            key={item.id}
            item={item}
            active={page === item.id}
            onClick={() => onPage(item.id)}
          />
        ))}
      </nav>
    </div>
  );
}

export default function WorkspaceLayout({
  user = {},
  entitlement,
  page,
  title,
  navigation = [],
  secondaryNavigation = [],
  toolNavigation = [],
  mobileNav = false,
  setMobileNav,
  onPage,
  onSignOut,
  children,
}) {
  const initial = (user?.name || user?.email || "W").slice(0, 1).toUpperCase();
  const planLabel =
    entitlement?.status === "active"
      ? `${entitlement.plan} plan`
      : entitlement?.status === "pending"
        ? `${entitlement.plan} pending`
        : "Free plan";

  const handleNavSelect = (id) => {
    onPage?.(id);
    setMobileNav?.(false);
  };

  return (
    <div className="workspace-shell relative flex min-h-screen bg-[#09294B] font-sans text-slate-900 antialiased selection:bg-[#20AD43]/20 selection:text-[#09294B]">
      <div aria-hidden="true" className="workspace-ambient" />
      {/* Mobile Backdrop */}
      {mobileNav && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNav?.(false)}
          className="fixed inset-0 z-30 cursor-pointer bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col justify-between overflow-y-auto border-r border-white/10 bg-[#09294B] px-4 py-5 text-white transition-transform duration-200 ease-out lg:static lg:z-10 lg:w-72 lg:shrink-0 lg:translate-x-0 ${
          mobileNav ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Subtle Dot Texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-0 w-72 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(#ffffff 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative z-10">
          {/* Brand Lockup */}
          <a
            href="/app"
            className="flex items-center gap-2.5 px-2 py-1 focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 font-display text-base font-extrabold text-white">
              w<span className="text-[#20AD43]">.</span>
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              wake-up call
            </span>
          </a>

          {/* Current Workspace Pill */}
          <div
            role="group"
            aria-label="Current workspace"
            className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-3 py-2.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#20AD43]/20 font-display text-sm font-extrabold text-[#4ade80]">
              {initial}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-white">
                {user?.name || "My workspace"}
              </span>
              <small className="block truncate text-xs font-medium text-slate-300">
                {planLabel}
              </small>
            </span>
          </div>

          {/* Navigation Groups */}
          <NavSection
            caption="Workspace"
            items={navigation}
            page={page}
            onPage={handleNavSelect}
          />
          <NavSection
            caption="Manage"
            items={secondaryNavigation}
            page={page}
            onPage={handleNavSelect}
            secondary
          />
          <NavSection
            caption="Create"
            items={toolNavigation}
            page={page}
            onPage={handleNavSelect}
            secondary
          />

          {user?.role === "admin" && (
            <div className="mt-5">
              <p className="mb-1.5 px-3.5 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Platform
              </p>
              <nav className="space-y-1" aria-label="Platform">
                <NavigationButton
                  item={{ id: "admin", label: "Admin", icon: ShieldCheck }}
                  active={adminPages?.has(page)}
                  onClick={() => handleNavSelect("admin")}
                />
              </nav>
            </div>
          )}
        </div>

        {/* Sidebar Bottom: Upgrade Card + Profile Trigger */}
        <div className="relative z-10 mt-8 space-y-3 pt-4">
          <div className="rounded-2xl border border-white/12 bg-white/7 p-4">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#20AD43]/20 text-[#4ade80]">
              <Sparkles size={14} />
            </span>
            <strong className="mt-2.5 block font-display text-sm font-extrabold text-white">
              Make more happen
            </strong>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Unlock unlimited websites and smarter experiments.
            </p>
            <button
              type="button"
              onClick={() => handleNavSelect("settings")}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#4ade80] transition-colors hover:text-white"
            >
              <span>Explore plans</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleNavSelect("profile")}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition-colors hover:bg-white/10"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/12 font-display text-xs font-extrabold text-white">
              {initial}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-white">
                {user?.name || user?.email}
              </span>
              <small className="block truncate text-[11px] text-slate-400">
                {user?.email}
              </small>
            </span>
            <Settings2 size={15} className="shrink-0 text-slate-400" />
          </button>
        </div>
      </aside>

      {/* Main Content Area over Navy Shell */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#09294B]">
        {/* Top Bar */}
        <header className="workspace-topbar relative z-10 flex h-16 shrink-0 items-center justify-between gap-4 px-4 text-white sm:px-6 lg:h-18 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav?.(true)}
              aria-label="Open navigation"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 lg:hidden"
            >
              <Menu size={19} />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              <span className="text-slate-300">Workspace</span>
              <ChevronRight size={14} className="shrink-0 text-slate-400" />
              <strong className="truncate font-display font-bold text-white">
                {title}
              </strong>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => handleNavSelect("notifications")}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/8 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              <Bell size={17} />
            </button>
            <button
              type="button"
              aria-label="Help"
              onClick={() => handleNavSelect("support")}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/8 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              <CircleHelp size={18} />
            </button>
            <button
              type="button"
              aria-label="Sign out"
              onClick={onSignOut}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/8 text-slate-200 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        {/* Curved Page Content Sheet */}
        <main className="workspace-sheet relative z-10 flex-1 rounded-t-[2.25rem] bg-[#F8FAFC] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] sm:rounded-t-[3rem] lg:rounded-t-[2.75rem]">
          <div className="workspace-content">{children}</div>
        </main>
      </div>
    </div>
  );
}