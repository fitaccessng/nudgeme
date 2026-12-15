import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, Bell,
  Check, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, CircleHelp, Code2, Copy, CreditCard,
  ExternalLink, Eye, FileText, Globe2, LayoutDashboard, LoaderCircle, LockKeyhole,
  LogOut, Mail, Menu, MousePointer2, Plus, Rocket, Settings2, ShieldCheck, Sparkles,
  Target, Trash2, Users, X, Zap,
} from "lucide-react";
import { templates, defaultPopup } from "./data/templates.js";
import {
  adminPages, authPages, navigation, pagePaths,
  publicPages, resolveRoute, routeTitles, secondaryNavigation, toolNavigation,
} from "./routes.js";
import PublicHomePage from "./pages/public/HomePage.jsx";
import FeaturesPage from "./pages/public/FeaturesPage.jsx";
import TemplatesPage from "./pages/public/TemplatesPage.jsx";
import PricingPage from "./pages/public/PricingPage.jsx";
import IntegrationsPublicPage from "./pages/public/IntegrationsPage.jsx";
import ContactPage from "./pages/public/ContactPage.jsx";
import AboutPage from "./pages/public/AboutPage.jsx";
import DocumentationPage from "./pages/public/DocumentationPage.jsx";
import FAQPage from "./pages/public/FAQPage.jsx";
import SignupPage from "./pages/auth/SignupPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage.jsx";
import EmailVerificationPage from "./pages/auth/EmailVerificationPage.jsx";
import OverviewPage from "./pages/workspace/OverviewPage.jsx";
import AudiencePage from "./pages/workspace/AudiencePage.jsx";
import AnalyticsPage from "./pages/workspace/AnalyticsPage.jsx";
import ExperimentsPage from "./pages/workspace/ExperimentsPage.jsx";
import WebsitesPage from "./pages/workspace/WebsitesPage.jsx";
import WebsiteDetailsPage from "./pages/workspace/WebsiteDetailsPage.jsx";
import InstallationPage from "./pages/workspace/InstallationPage.jsx";
import WorkspaceTemplatesPage from "./pages/workspace/TemplatesPage.jsx";
import OnboardingPage from "./pages/workspace/OnboardingPage.jsx";
import AIAssistantPage from "./pages/workspace/AIAssistantPage.jsx";
import WorkspaceNotificationsPage from "./pages/workspace/NotificationsPage.jsx";
import PopupsPage from "./pages/workspace/PopupsPage.jsx";
import UsagePage from "./pages/workspace/UsagePage.jsx";
import WorkspaceLayout from "./layouts/WorkspaceLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import EditorLayout from "./layouts/EditorLayout.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "";
function csrfToken() {
  const entry = document.cookie.split("; ").find((item) => item.startsWith("nudge_csrf="));
  return entry ? decodeURIComponent(entry.slice("nudge_csrf=".length)) : "";
}

async function api(path, options = {}) {
  const method = options.method || "GET";
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = csrfToken();
    if (csrf) headers.set("X-CSRF-Token", csrf);
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function App() {
  const [user, setUser] = useState(undefined);
  const [pendingPlan, setPendingPlan] = useState("");
  const [planAvailability, setPlanAvailability] = useState({});
  const [route, setRoute] = useState(() => resolveRoute(window.location.pathname, window.location.search));
  const page = route.page;
  const authMode = page === "signup" ? "register" : page === "login" ? "login" : "";
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [websites, setWebsites] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [leads, setLeads] = useState([]);
  const [experiments, setExperiments] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [dashboard, setDashboard] = useState({});
  const [analytics, setAnalytics] = useState({});
  const [entitlement, setEntitlement] = useState(null);
  const [aiStatus, setAiStatus] = useState({ enabled: false, modelLabel: "Checking AI model…" });
  const [installation, setInstallation] = useState(null);
  const [editing, setEditing] = useState(null);
  const [builder, setBuilder] = useState(defaultPopup);
  const [activeWebsite, setActiveWebsite] = useState("");
  const [copied, setCopied] = useState(false);

  function setPage(nextPage, href) {
    const path = href || pagePaths[nextPage] || "/";
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    setRoute(resolveRoute(window.location.pathname, window.location.search));
    setMobileNav(false);
    if (page === "editor") setModal("");
    window.scrollTo(0, 0);
  }

  function setAuthMode(mode) {
    setPage(mode === "register" ? "signup" : "login");
  }

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRoute(window.location.pathname, window.location.search);
      setRoute(next);
      setModal("");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.title = `${routeTitles[page] || "Wake-up Call"} — Wake-up Call`;
  }, [page]);

  const refresh = useCallback(async () => {
    const [summary, siteData, campaignData, leadData, experimentData, webhookData, analyticsData, billingData] =
      await Promise.all([
        api("/api/dashboard"),
        api("/api/websites"),
        api("/api/campaigns"),
        api("/api/leads"),
        api("/api/experiments"),
        api("/api/integrations/webhooks"),
        api("/api/analytics"),
        api("/api/billing/entitlement"),
      ]);
    setDashboard(summary || {});
    setWebsites(siteData.items || []);
    setCampaigns(campaignData.items || []);
    setLeads(leadData.items || []);
    setExperiments(experimentData.items || []);
    setWebhooks(webhookData.items || []);
    setAnalytics(analyticsData || {});
    setEntitlement(billingData?.entitlement || null);
    setActiveWebsite((current) => current && siteData.items.some((site) => site.id === current)
      ? current : siteData.items[0]?.id || "");
  }, []);

  useEffect(() => {
    api("/api/auth/me")
      .then((profile) => setUser(profile))
      .catch((error) => {
        if (error.status !== 401) setNotice(error.message);
        setUser(null);
      });
  }, []);

  useEffect(() => {
    api("/api/billing/plans")
      .then((data) => setPlanAvailability(Object.fromEntries(
        (data.plans || []).map((plan) => [plan.id, Boolean(plan.checkoutAvailable)]),
      )))
      .catch((error) => setNotice(error.message));
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    refresh().catch((error) => setNotice(error.message));
    const timer = window.setInterval(() => {
      refresh().catch((error) => setNotice(error.message));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user, refresh]);

  useEffect(() => {
    if (!user) return;
    api("/api/ai/status")
      .then(setAiStatus)
      .catch((error) => setAiStatus({ enabled: false, modelLabel: error.message }));
  }, [user]);

  useEffect(() => {
    if (!user || !["websites", "websiteDetails", "installation"].includes(page) || !activeWebsite) return;
    let current = true;
    setInstallation(null);
    api(`/api/websites/${activeWebsite}/installation`)
      .then((data) => { if (current) setInstallation(data); })
      .catch((error) => { if (current) setNotice(error.message); });
    return () => { current = false; };
  }, [user, page, activeWebsite]);

  useEffect(() => {
    const requestedWebsiteId = route.params.websiteId;
    if (requestedWebsiteId && websites.some((site) => site.id === requestedWebsiteId) && activeWebsite !== requestedWebsiteId) {
      setActiveWebsite(requestedWebsiteId);
    }
  }, [route.params.websiteId, websites, activeWebsite]);

  useEffect(() => {
    if (!user) return;
    if (page === "editor") {
      if (route.params.campaignId) {
        const campaign = campaigns.find((item) => item.id === route.params.campaignId);
        if (campaign && editing?.id !== campaign.id) openBuilder(campaign);
      }
    } else {
      setModal((current) => current === "builder" ? "" : current);
    }
  }, [user, page, route.params.campaignId, campaigns]);

  useEffect(() => {
    if (user === null && (page.startsWith("admin") || page === "overview" || page === "campaigns" || page === "editor" || page === "websites" || page === "websiteDetails" || page === "installation" || page === "audience" || page === "analytics" || page === "experiments" || page === "integrations" || page === "ai" || page === "notifications" || page === "profile" || page === "settings" || page === "security" || page === "billing" || page === "subscription" || page === "usage" || page === "support" || page === "onboarding")) {
      setPage("login");
    }
  }, [user, page]);

  useEffect(() => {
    if (user && authPages.has(page)) setPage("overview");
  }, [user, page]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const counts = useMemo(() => ({
    impressions: analytics.impressions ?? dashboard.impressions ?? 0,
    clicks: analytics.clicks ?? dashboard.clicks ?? 0,
    conversions: analytics.conversions ?? dashboard.conversions ?? 0,
    leads: analytics.leads ?? dashboard.leads ?? leads.length,
  }), [analytics, dashboard, leads.length]);

  async function submitAuth(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await api(`/api/auth/${authMode}`, {
        method: "POST",
        body: {
          email: form.get("email"),
          password: form.get("password"),
          ...(authMode === "register" ? { name: form.get("name") } : {}),
        },
      });
      setUser(await api("/api/auth/me"));
      const selectedPlan = authMode === "register" ? pendingPlan : "";
      setPendingPlan("");
      setPage(authMode === "register" ? "onboarding" : "overview");
      setNotice(authMode === "register" ? "Your workspace is ready." : "Welcome back.");
      if (selectedPlan) await checkout(selectedPlan);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset(email) {
    setBusy(true);
    try {
      return await api("/api/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
    } finally {
      setBusy(false);
    }
  }

  async function completePasswordReset(token, newPassword) {
    setBusy(true);
    try {
      return await api("/api/auth/reset-password", {
        method: "POST",
        body: { token, newPassword },
      });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await api("/api/auth/logout", { method: "POST" });
      setUser(null);
      setPage("home");
      setNotice("You’ve been signed out.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  function openBuilder(campaign = null, template = null) {
    setEditing(campaign);
    setBuilder(campaign ? {
      ...defaultPopup,
      name: campaign.name,
      headline: campaign.content?.title || campaign.headline || "",
      body: campaign.content?.body || campaign.body || "",
      buttonText: campaign.content?.buttonText || campaign.buttonText || "",
      buttonUrl: campaign.content?.buttonUrl || campaign.buttonUrl || "",
      format: campaign.config?.type || campaign.format || "modal",
      trigger: campaign.config?.trigger || campaign.trigger || "delay",
      delay: campaign.config?.delayMs ? campaign.config.delayMs / 1000 : campaign.delay || 4,
      scrollDepth: campaign.config?.scrollPercent || campaign.scrollDepth || 50,
      clickSelector: campaign.config?.clickSelector || "",
      inactivityMs: campaign.config?.inactivityMs || 30000,
      frequency: campaign.config?.frequency || campaign.frequency || "daily",
      devices: campaign.config?.devices || campaign.devices || defaultPopup.devices,
      urlRules: campaign.config?.targeting?.paths || campaign.urlRules || [],
      formEnabled: campaign.content?.form ?? campaign.formEnabled ?? false,
      theme: { ...defaultPopup.theme, ...(campaign.config?.theme || campaign.theme || {}) },
      interaction: campaign.config?.interaction || campaign.interaction,
      blocks: campaign.config?.blocks || defaultPopup.blocks,
    } : { ...defaultPopup, ...template?.fill });
    const href = campaign ? `${pagePaths.campaigns}/${encodeURIComponent(campaign.id)}/edit` : pagePaths.editor;
    setPage("editor", href);
  }

  async function saveCampaign(publish = false) {
    if (builder.trigger === "click" && !builder.clickSelector.trim()) {
      setNotice("Add a CSS selector for the element that should open this popup.");
      return;
    }
    if (!activeWebsite && !editing) {
      setModal("website");
      setNotice("Add a website before creating a popup.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...(editing ? {} : { websiteId: activeWebsite }),
        name: builder.name.trim(),
        headline: builder.headline.trim(),
        body: builder.body.trim(),
        buttonText: builder.buttonText.trim(),
        buttonUrl: builder.buttonUrl.trim(),
        format: builder.format,
        trigger: builder.trigger,
        delay: Number(builder.delay) || 0,
        scrollDepth: Number(builder.scrollDepth) || 50,
        frequency: builder.frequency,
        devices: builder.devices,
        urlRules: builder.urlRules,
        formEnabled: builder.formEnabled,
        theme: builder.theme,
        interaction: builder.interaction,
        blocks: builder.blocks,
        config: {
          clickSelector: builder.clickSelector.trim(),
          inactivityMs: Number(builder.inactivityMs) || 30000,
        },
      };
      const saved = editing
        ? await api(`/api/campaigns/${editing.id}`, { method: "PATCH", body: payload })
        : await api("/api/campaigns", { method: "POST", body: payload });
      if (publish) await api(`/api/campaigns/${saved.id}/publish`, { method: "POST", body: {} });
      await refresh();
      setModal("");
      setPage("campaigns");
      setNotice(publish ? "Popup published. It will appear on your connected website." : "Draft saved.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleCampaign(campaign) {
    try {
      await api(`/api/campaigns/${campaign.id}/${campaign.status === "published" ? "unpublish" : "publish"}`, {
        method: "POST", body: {},
      });
      await refresh();
      setNotice(campaign.status === "published" ? "Popup paused." : "Popup is live.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function deleteCampaign(campaign) {
    if (!window.confirm(`Delete “${campaign.name}”? This cannot be undone.`)) return;
    try {
      await api(`/api/campaigns/${campaign.id}`, { method: "DELETE" });
      await refresh();
      setNotice("Campaign deleted.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function createWebsite(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const site = await api("/api/websites", {
        method: "POST",
        body: { name: form.get("name"), domains: [form.get("url")] },
      });
      await refresh();
      setActiveWebsite(site.id);
      setModal("");
      setNotice("Website connected. Add the installation snippet to start publishing.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteWebsite(website) {
    if (!window.confirm(`Remove ${website.name} and its campaigns, leads, and analytics? This cannot be undone.`)) return;
    try {
      await api(`/api/websites/${website.id}`, { method: "DELETE" });
      setInstallation(null);
      await refresh();
      setNotice("Website and its associated data were removed.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function createWebhook(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await api("/api/integrations/webhooks", {
        method: "POST",
        body: {
          websiteId: form.get("websiteId"),
          url: form.get("url"),
          events: ["lead.created", "campaign.conversion"],
          active: true,
        },
      });
      await refresh();
      setModal("");
      setNotice("Webhook destination saved.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function generateWithAI(description) {
    const prompt = description || window.prompt("Describe your offer and who it’s for");
    if (!prompt) return;
    setBusy(true);
    try {
      const data = await api("/api/ai/generate", {
        method: "POST", body: { prompt, campaign: builder },
      });
      setBuilder((current) => ({
        ...current,
        name: data.content.name,
        headline: data.content.headline,
        body: data.content.body,
        buttonText: data.content.buttonText,
        buttonUrl: data.content.buttonUrl,
        format: data.content.format,
        trigger: data.content.trigger,
        formEnabled: data.content.formEnabled,
      }));
      setNotice("Popup generated. Review it before publishing.");
      return data.content;
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function createVariant(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await api("/api/experiments", {
        method: "POST",
        body: {
          campaignId: form.get("campaignId"),
          name: form.get("name"),
          headline: form.get("headline"),
          body: form.get("body"),
          buttonText: form.get("buttonText"),
          weight: Number(form.get("weight")) || 50,
        },
      });
      await refresh();
      setModal("");
      setNotice("A/B test variant created. Publish the campaign to begin comparing performance.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function copySnippet() {
    if (!installation?.snippet) return;
    try {
      await navigator.clipboard.writeText(installation.snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice("Could not access the clipboard. Select and copy the snippet instead.");
    }
  }

  async function checkout(plan) {
    setBusy(true);
    try {
      const result = await api("/api/billing/checkout", { method: "POST", body: { plan } });
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function openBillingPortal() {
    setBusy(true);
    try {
      const result = await api("/api/billing/portal", { method: "POST", body: {} });
      window.location.assign(result.url);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  function startCheckout(plan) {
    if (user) {
      void checkout(plan);
      return;
    }
    setPendingPlan(plan);
    setAuthMode("register");
  }

  if (user === undefined) {
    return <div className="boot-screen"><span className="brand-mark">w.</span><LoaderCircle className="spin" size={20} /></div>;
  }

  if (publicPages.has(page)) {
    const publicPageProps = { onAuth: setAuthMode, onCheckout: startCheckout, busy, planAvailability };
    const PublicPageComponent = {
      home: PublicHomePage,
      features: FeaturesPage,
      templates: TemplatesPage,
      pricing: PricingPage,
      integrationsPublic: IntegrationsPublicPage,
      contact: ContactPage,
      about: AboutPage,
      docs: DocumentationPage,
      faq: FAQPage,
    }[page];
    return (
      <>
        <PublicPageComponent {...publicPageProps} />
        {notice && <Toast message={notice} onClose={() => setNotice("")} />}
      </>
    );
  }

  if (!user) {
    const AuthPageComponent = {
      signup: SignupPage,
      login: LoginPage,
      forgotPassword: ForgotPasswordPage,
      resetPassword: ResetPasswordPage,
      verifyEmail: EmailVerificationPage,
    }[page] || LoginPage;
    return (
      <>
        <AuthPageComponent
          onModeChange={setAuthMode}
          onSubmit={submitAuth}
          onRequestReset={requestPasswordReset}
          onResetPassword={completePasswordReset}
          busy={busy}
        />
        {notice && <Toast message={notice} onClose={() => setNotice("")} />}
      </>
    );
  }

  if (page === "editor") {
    return <>
      <EditorLayout><BuilderModal value={builder} setValue={setBuilder} websites={websites} activeWebsite={activeWebsite} setActiveWebsite={setActiveWebsite} editing={editing} onClose={() => { setModal(""); setPage("campaigns"); }} onSave={saveCampaign} onAI={generateWithAI} busy={busy} /></EditorLayout>
      {notice && <Toast message={notice} onClose={() => setNotice("")} />}
    </>;
  }

  if (adminPages.has(page) && user.role !== "admin") {
    return <main className="admin-access-denied"><span className="section-overline">RESTRICTED AREA</span><h1>Administrator access required.</h1><p>This area is only available to authorised platform administrators.</p><button className="button button-dark" onClick={() => setPage("overview")}>Return to your workspace <ArrowRight size={15} /></button></main>;
  }

  const title = routeTitles[page] || "Overview";
  const pageContent = <>
          {page === "overview" && <OverviewPage dashboard={dashboard} campaigns={campaigns} websites={websites} counts={counts} onPage={setPage} onCreate={() => openBuilder()} />}
          {page === "campaigns" && <PopupsPage campaigns={campaigns} websites={websites} activeWebsite={activeWebsite} setActiveWebsite={setActiveWebsite} onCreate={() => openBuilder()} onEdit={openBuilder} onToggle={toggleCampaign} onDelete={deleteCampaign} />}
          {page === "websites" && <WebsitesPage websites={websites} activeWebsite={activeWebsite} setActiveWebsite={(id) => { setActiveWebsite(id); setPage("websiteDetails", `${pagePaths.websiteDetails}/${encodeURIComponent(id)}`); }} onCreate={() => setModal("website")} />}
          {page === "websiteDetails" && <WebsiteDetailsPage website={websites.find((site) => site.id === route.params.websiteId)} campaigns={campaigns} onInstall={() => setPage("installation", `${pagePaths.installation}?website=${encodeURIComponent(route.params.websiteId || "")}`)} onCampaigns={() => setPage("campaigns")} />}
          {page === "installation" && <InstallationPage websites={websites} activeWebsite={activeWebsite} setActiveWebsite={(id) => { setActiveWebsite(id); setPage("installation", `${pagePaths.installation}?website=${encodeURIComponent(id)}`); }} installation={installation} copied={copied} onCopy={copySnippet} onCreate={() => setModal("website")} />}
          {page === "audience" && <AudiencePage leads={leads} />}
          {page === "analytics" && <AnalyticsPage counts={counts} campaigns={campaigns} />}
          {page === "experiments" && <ExperimentsPage experiments={experiments} campaigns={campaigns} onCreate={() => setModal("variant")} />}
          {page === "integrations" && <Integrations websites={websites} webhooks={webhooks} onCreate={() => setModal("webhook")} onDelete={async (id) => { try { await api(`/api/webhooks/${id}`, { method: "DELETE" }); await refresh(); setNotice("Webhook destination removed."); } catch (error) { setNotice(error.message); } }} />}
          {page === "workspaceTemplates" && <WorkspaceTemplatesPage onSelect={(template) => openBuilder(null, template)} />}
          {page === "ai" && <AIAssistantPage busy={busy} aiStatus={aiStatus} onGenerate={generateWithAI} onOpenEditor={() => setPage("editor")} />}
          {page === "notifications" && <WorkspaceNotificationsPage />}
          {page === "settings" && <Settings user={user} plan={entitlement?.status === "active" ? entitlement.plan : "free"} onSave={async (values) => { try { const updated = await api("/api/auth/me", { method: "PATCH", body: values }); setUser(updated); setNotice("Your profile has been updated."); return true; } catch (error) { setNotice(error.message); return false; } }} onPassword={async (values) => { try { await api("/api/auth/change-password", { method: "POST", body: values }); setNotice("Password updated."); return true; } catch (error) { setNotice(error.message); return false; } }} onCheckout={checkout} />}
          {page === "profile" && <Settings user={user} section="profile" onSave={async (values) => { try { const updated = await api("/api/auth/me", { method: "PATCH", body: values }); setUser(updated); setNotice("Your profile has been updated."); return true; } catch (error) { setNotice(error.message); return false; } }} onPassword={async (values) => { try { await api("/api/auth/change-password", { method: "POST", body: values }); setNotice("Password updated."); return true; } catch (error) { setNotice(error.message); return false; } }} onCheckout={checkout} />}
          {page === "security" && <Settings user={user} section="security" onSave={async () => false} onPassword={async (values) => { try { await api("/api/auth/change-password", { method: "POST", body: values }); setNotice("Password updated."); return true; } catch (error) { setNotice(error.message); return false; } }} onCheckout={checkout} />}
          {page === "onboarding" && <OnboardingPage websites={websites} campaigns={campaigns} onPage={(next) => setPage(next === "templates" ? "workspaceTemplates" : next)} onCreate={() => openBuilder()} />}
          {page === "usage" && <UsagePage entitlement={entitlement} websites={websites} campaigns={campaigns} counts={counts} onPage={setPage} />}
          {["billing", "subscription", "support"].includes(page) && <AccountPlaceholder page={page} entitlement={entitlement} websites={websites} campaigns={campaigns} onCheckout={checkout} onPortal={openBillingPortal} busy={busy} />}
          {["admin", "adminUsers", "adminWebsites", "adminCampaigns", "adminPayments"].includes(page)
            ? <Admin section={{ admin: "overview", adminUsers: "users", adminWebsites: "sites", adminCampaigns: "campaigns", adminPayments: "payments" }[page]} onPage={setPage} />
            : adminPages.has(page) && <AdminPlaceholder page={page} onPage={setPage} />}
  </>;

  return <>
    {adminPages.has(page)
      ? <AdminLayout page={page} onPage={setPage}>{pageContent}</AdminLayout>
      : <WorkspaceLayout
          user={user}
          entitlement={entitlement}
          page={page}
          title={title}
          navigation={navigation}
          secondaryNavigation={secondaryNavigation}
          toolNavigation={toolNavigation}
          mobileNav={mobileNav}
          setMobileNav={setMobileNav}
          onPage={setPage}
          onSignOut={signOut}
        >
          {pageContent}
          {modal === "website" && <WebsiteModal onSubmit={createWebsite} onClose={() => setModal("")} busy={busy} />}
          {modal === "webhook" && <WebhookModal websites={websites} onSubmit={createWebhook} onClose={() => setModal("")} busy={busy} />}
          {modal === "variant" && <VariantModal campaigns={campaigns.filter((campaign) => campaign.status !== "draft")} onSubmit={createVariant} onClose={() => setModal("")} busy={busy} />}
        </WorkspaceLayout>}
    {notice && <Toast message={notice} onClose={() => setNotice("")} />}
  </>;
}

function NavItem({ item, active, onClick }) {
  const Icon = item.icon;
  return <button className={`nav-item ${active ? "nav-item-active" : ""}`} onClick={onClick}><Icon size={17} strokeWidth={1.8} /><span>{item.label}</span></button>;
}

function Landing({ onAuth, onCheckout, busy, planAvailability }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <a className="brand-lockup brand-dark" href={pagePaths.home}><span className="brand-mark">w.</span><span>wake-up call</span></a>
        <nav className="landing-links"><a href={pagePaths.features}>Features</a><a href={pagePaths.templates}>Templates</a><a href={pagePaths.integrationsPublic}>Integrations</a><a href={pagePaths.pricing}>Pricing</a></nav>
        <div className="landing-actions"><button className="text-button" onClick={() => onAuth("login")}>Log in</button><button className="button button-dark button-small" onClick={() => onAuth("register")}>Get started <ArrowRight size={15} /></button></div>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A better kind of popup</div>
          <h1>Give good visitors<br />a <em>good reason</em><br />to stay.</h1>
          <p>Thoughtful popups that turn a passing visit into a real connection. Designed in minutes. No code, no noise.</p>
          <div className="hero-cta"><button className="button button-lime" onClick={() => onAuth("register")}>Make your first popup <ArrowRight size={16} /></button><a className="watch-link" href={pagePaths.features}><span className="play-icon">▶</span> See how it works</a></div>
          <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><div><strong>Made for people, not pageviews.</strong><small>Join teams building better experiences.</small></div></div>
        </div>
        <div className="hero-stage">
          <div className="stage-grid" />
          <div className="stage-label"><span>LIVE PREVIEW</span><span className="stage-pulse" /> YOUR SITE, WITH A LITTLE MORE MAGIC</div>
          <div className="store-window">
            <div className="store-top"><span className="window-dots"><i /><i /><i /></span><span>thegoodkind.co</span><span className="store-cart">Bag (0)</span></div>
            <div className="store-menu"><span>THE GOOD KIND</span><span>New in &nbsp;&nbsp; Shop &nbsp;&nbsp; Our story</span><span>Search</span></div>
            <div className="store-photo"><div className="plant plant-one" /><div className="plant plant-two" /><div className="vase" /><div className="photo-caption"><small>MADE TO KEEP</small><strong>Little things.<br />Long stories.</strong></div></div>
            <div className="store-products"><span>Objects for slower days</span><span>Shop our edit <ArrowRight size={13} /></span></div>
          </div>
          <div className="hero-popup"><span className="popup-close" aria-hidden="true"><X size={14} /></span><span className="popup-spark">✳</span><small>A LITTLE HELLO</small><h3>Good things,<br />in your inbox.</h3><p>Join our list and take 10% off your first order.</p><div className="popup-input">Your email address</div><div className="popup-cta">Save my 10% <ArrowRight size={13} /></div><div className="popup-note">No noise. Just the good stuff.</div></div>
          <div className="floating-proof"><span className="proof-check"><Check size={12} /></span><span><b>Popup published</b><small>Looking good on thegoodkind.co</small></span><span className="proof-time">just now</span></div>
          <div className="stage-sticker">less noise,<br /><b>more yes.</b></div>
        </div>
      </section>
      <section className="logo-strip"><span>MADE FOR THE PLACES YOU ALREADY BUILD</span><div><b>shopify</b><b>Wix</b><b>Webflow</b><b>WordPress</b><b>your own thing</b></div></section>
      <section id="how" className="landing-section intro-section"><div className="section-overline">THE GOOD PART</div><h2>Helpful, not <em>in the way.</em></h2><p className="section-intro">The internet has enough interruptions. Wake-up Call makes the ones that matter feel like they belong.</p><div className="feature-grid"><Feature icon={MousePointer2} index="01" title="Right place. Right moment." text="Show the right message when visitors are ready—not the second they land." /><Feature icon={Sparkles} index="02" title="A look that feels like yours." text="Start with a considered template, then make every detail your own." /><Feature icon={BarChart3} index="03" title="Know what’s working." text="Real visitor interactions, clear performance, and experiments you can trust." /></div></section>
      <section id="templates" className="template-band"><div><div className="section-overline">A GOOD PLACE TO START</div><h2>Skip the blank canvas.</h2><p>Pick a starting point. Make it yours. Launch when it feels right.</p><button className="button button-dark" onClick={() => onAuth("register")}>Explore the templates <ArrowRight size={15} /></button></div><div className="template-stack"><div className="template-card template-card-front"><span className="template-tag">WELCOME OFFER</span><b>A little something<br />for your first order.</b><div className="template-line" /><small>HELLO10 · COPY CODE</small></div><div className="template-card template-card-back"><span className="template-tag">EXIT INTENT</span><b>Leaving already?</b><small>Take 10% with you.</small></div><span className="template-orbit orbit-a" /><span className="template-orbit orbit-b" /></div></section>
      <section id="pricing" className="pricing-section"><div className="section-overline">SIMPLE BY DESIGN</div><h2>Room to grow.<br /><em>Nothing to guess.</em></h2><div className="pricing-grid"><PriceCard name="Free" price="$0" description="A lovely place to begin." features={["Popup editor & templates", "All five popup formats", "Consent-based lead capture", "Real campaign analytics"]} onClick={() => onAuth("register")} cta="Start for free" /><PriceCard name="Starter" price="Monthly" description="Billed through your Bachs checkout." features={["Monthly subscription", "Experiment with variants", "Connect secure webhooks", "Price set in your billing account"]} onClick={() => onCheckout("starter")} cta="Choose Starter" featured busy={busy} checkoutReady={planAvailability.starter} /><PriceCard name="Lifetime" price="One-time" description="A single payment through Bachs." features={["One-time payment", "No recurring subscription", "Use current platform features", "Price set in your billing account"]} onClick={() => onCheckout("lifetime")} cta="Get lifetime access" busy={busy} checkoutReady={planAvailability.lifetime} /></div><p className="pricing-note">Bachs product settings determine checkout amounts. Plan-specific usage limits are not configured yet.</p></section>
      <footer className="landing-footer"><a className="brand-lockup brand-dark" href={pagePaths.home}><span className="brand-mark">w.</span><span>wake-up call</span></a><nav className="public-footer-links"><a href={pagePaths.about}>About</a><a href={pagePaths.docs}>Documentation</a><a href={pagePaths.faq}>FAQ</a><a href={pagePaths.contact}>Contact</a></nav><span>© 2026 Wake-up Call</span></footer>
    </div>
  );
}

function PublicNav({ active, onAuth }) {
  const links = [
    ["features", "Features"], ["templates", "Templates"], ["pricing", "Pricing"],
    ["integrationsPublic", "Integrations"], ["docs", "Docs"],
  ];
  return <header className="landing-nav public-page-nav">
    <a className="brand-lockup brand-dark" href={pagePaths.home}><span className="brand-mark">w.</span><span>wake-up call</span></a>
    <nav className="landing-links">{links.map(([id, label]) => <a key={id} href={pagePaths[id]} aria-current={active === id ? "page" : undefined}>{label}</a>)}</nav>
    <div className="landing-actions"><a className="text-button" href={pagePaths.login}>Log in</a><button className="button button-dark button-small" onClick={() => onAuth("register")}>Get started <ArrowRight size={15} /></button></div>
  </header>;
}

function MarketingPage({ page, onAuth, onCheckout, busy, planAvailability }) {
  const featureItems = [
    [MousePointer2, "Meet the moment", "Choose delay, exit intent, scroll depth, click, and inactivity triggers; tune display frequency and devices."],
    [Sparkles, "Make it feel like you", "Start from a template, choose a popup format, and adjust copy, colors, and content blocks in the editor."],
    [Target, "Reach the right visitors", "Set domain and URL rules, device targeting, and frequency controls before you publish."],
    [BarChart3, "Measure real outcomes", "Review consented impressions, clicks, leads, and conversions from your connected sites."],
    [Activity, "Compare variations", "Add campaign variants and compare recorded visitor interactions with baseline performance."],
    [Code2, "Connect your tools", "Install one JavaScript snippet and route consented events to HTTPS webhook endpoints."],
  ];
  const heading = {
    features: ["A little more thoughtful.", "Everything you need to make useful, on-brand popups."],
    templates: ["Start with a good idea.", "Pick a considered starting point, then make the popup yours."],
    pricing: ["Simple by design.", "Choose a plan that matches the way you work. Checkout depends on platform billing configuration."],
    integrationsPublic: ["Good things, connected.", "Install on your website and route consented events to your own tools."],
    contact: ["We’re listening.", "Questions about Wake-up Call? Reach our team directly."],
    about: ["Less noise. More connection.", "Wake-up Call helps websites make the right invitation at the right moment."],
    docs: ["A clear path to launch.", "Install the SDK, publish a campaign, and record consented interactions."],
    faq: ["Good questions.", "A few straightforward answers about setting up and using Wake-up Call."],
  }[page] || ["Wake-up Call", "Make every visit count."];
  return <div className="landing public-page">
    <PublicNav active={page} onAuth={onAuth} />
    <main>
      <section className="public-page-heading"><span className="section-overline">WAKE-UP CALL / {page === "integrationsPublic" ? "INTEGRATIONS" : page.toUpperCase()}</span><h1>{heading[0]}</h1><p>{heading[1]}</p></section>
      {page === "features" && <section className="public-feature-grid">{featureItems.map(([Icon, title, text], index) => <article className="public-feature-card" key={title}><span className="public-feature-icon"><Icon size={18} /></span><small>0{index + 1}</small><h2>{title}</h2><p>{text}</p></article>)}</section>}
      {page === "templates" && <section className="public-template-grid">{templates.map((template, index) => { const Icon = template.icon; return <article className={`public-template-card template-tone-${template.color}`} key={template.label}><div className="public-template-top"><span><Icon size={17} /></span><small>{template.category}</small></div><div className="template-mock"><span className="template-tag">{template.label.toUpperCase()}</span><b>{template.fill.headline}</b><p>{template.fill.body}</p><span className="template-mock-button">{template.fill.buttonText}</span></div><button className="button button-outline" onClick={() => onAuth("register")}>Use this template <ArrowRight size={14} /></button></article>; })}</section>}
      {page === "pricing" && <section className="public-pricing-grid">
        <PriceCard name="Free" price="$0" description="A lovely place to begin." features={["Popup editor & templates", "Five popup formats", "Consent-based lead capture", "Campaign analytics"]} onClick={() => onAuth("register")} cta="Start for free" />
        <PriceCard name="Starter" price="Bachs-set" description="For growing websites." features={["Subscription product", "Campaign variants", "Secure webhook destinations", "Price set in your Bachs account"]} onClick={() => onCheckout("starter")} cta="Choose Starter" busy={busy} checkoutReady={planAvailability.starter} />
        <PriceCard name="Pro" price="Bachs-set" description="For teams ready to optimize." features={["Subscription product", "Advanced campaign experiments", "All current platform features", "Price set in your Bachs account"]} onClick={() => onCheckout("pro")} cta="Choose Pro" featured busy={busy} checkoutReady={planAvailability.pro} />
        <PriceCard name="Agency" price="Let’s talk" description="For teams managing multiple brands." features={["Discuss your workflow", "Plan limits require configuration", "Custom onboarding can be arranged", "Contact the team"]} onClick={() => { window.location.href = "mailto:support@wakeupcall.app?subject=Agency%20plan"; }} cta="Contact us" />
      </section>}
      {page === "integrationsPublic" && <section className="public-info-grid"><article><h2>Website platforms</h2><p>Use the installation snippet with WordPress, Shopify, Wix, Webflow, React, or a custom HTML site. Add the script to your site and verify its registered domain.</p><div className="platform-strip">{["WordPress", "Shopify", "Wix", "Webflow", "React", "Custom HTML"].map((item) => <span className="platform-chip" key={item}>{item}</span>)}</div></article><article><h2>Automation and email tools</h2><p>HTTPS webhook destinations are supported for consented lead and conversion events. Direct Mailchimp, Brevo, and HubSpot connections are not yet available.</p><a className="button button-dark" href={pagePaths.docs}>Read installation docs <ArrowRight size={14} /></a></article></section>}
      {page === "contact" && <section className="public-info-grid"><article><h2>Talk to a human</h2><p>Send product questions, accessibility feedback, or account inquiries to our support inbox.</p><a className="button button-dark" href="mailto:support@wakeupcall.app">Email support <Mail size={15} /></a></article><article><h2>Need help installing?</h2><p>Our installation guide explains where to add the script and how to verify the website domain.</p><a className="button button-outline" href={pagePaths.docs}>Open documentation <ArrowRight size={14} /></a></article></section>}
      {page === "about" && <section className="public-story"><p>Most website popups ask for attention before earning it. Wake-up Call is built around a simpler idea: make an invitation useful, well-timed, and respectful of the visitor.</p><p>Our product gives small teams a visual way to create campaigns, target them thoughtfully, and understand their results without adding a heavyweight toolchain.</p><a className="button button-dark" href={pagePaths.signup}>Build your first popup <ArrowRight size={14} /></a></section>}
      {page === "docs" && <section className="public-docs"><article><span>01</span><div><h2>Connect a website</h2><p>Create an account, add your site and its domain, then copy its unique installation snippet from the dashboard.</p></div></article><article><span>02</span><div><h2>Install the SDK</h2><p>Paste the snippet before the closing body tag or use your platform’s custom code area. Publish the site and confirm the registered domain.</p></div></article><article><span>03</span><div><h2>Create and publish</h2><p>Build a campaign, choose a trigger and audience rules, preview it, then publish it to the connected website.</p></div></article><article><span>04</span><div><h2>Respect consent</h2><p>SDK analytics events are recorded only after analytics consent. Lead forms record contact details only when a visitor submits consent.</p></div></article></section>}
      {page === "faq" && <section className="public-faq">{[
        ["Do I need to write code?", "No. Create campaigns in the visual editor. Installing the snippet is a one-time copy-and-paste step, or you can share it with a developer."],
        ["Which website platforms work?", "The SDK can be installed on WordPress, Shopify, Wix, Webflow, React, and custom HTML websites."],
        ["When are analytics recorded?", "The widget sends analytics only when the visitor has explicitly granted analytics consent. Lead submission requires separate visitor consent."],
        ["Can I connect an email provider?", "Direct provider integrations are not available yet. You can configure HTTPS webhook destinations; automatic delivery still requires an event worker."],
        ["Can I change or cancel my plan?", "Paid checkout uses Bachs when the platform owner has configured it. Subscription access is updated from verified Bachs webhooks; the billing portal is available for customers with an established Bachs billing profile."],
      ].map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{answer}</p></details>)}</section>}
      {page !== "pricing" && <section className="public-page-cta"><div><span className="section-overline">MAKE EVERY VISIT COUNT</span><h2>A better popup starts with a good moment.</h2></div><button className="button button-lime" onClick={() => onAuth("register")}>Get started <ArrowRight size={15} /></button></section>}
    </main>
    <footer className="landing-footer"><a className="brand-lockup brand-dark" href={pagePaths.home}><span className="brand-mark">w.</span><span>wake-up call</span></a><nav className="public-footer-links">{[["about", "About"], ["docs", "Documentation"], ["faq", "FAQ"], ["contact", "Contact"]].map(([id, label]) => <a href={pagePaths[id]} key={id}>{label}</a>)}</nav><span>© 2026 Wake-up Call</span></footer>
  </div>;
}

function Feature({ icon: Icon, index, title, text }) {
  return <article className="feature-card"><div className="feature-top"><span>{index}</span><Icon size={19} /></div><h3>{title}</h3><p>{text}</p></article>;
}

function PriceCard({ name, price, description, features, onClick, cta, featured, busy, checkoutReady }) {
  const isDescriptor = price.length > 5;
  const isPaid = ["Starter", "Pro", "Lifetime"].includes(name);
  return <article className={`price-card ${featured ? "price-featured" : ""}`}><div className="price-head"><span>{name}</span>{featured && <small>MOST POPULAR</small>}</div><div className={`price-amount ${isDescriptor ? "price-label" : ""}`}>{price}<small>{["Starter", "Pro", "Lifetime"].includes(name) ? "via Bachs" : ""}</small></div><p>{description}</p><ul>{features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul><button className={`button ${featured ? "button-lime" : "button-outline"}`} onClick={onClick} disabled={busy || (isPaid && checkoutReady !== true)}>{isPaid && checkoutReady !== true ? "Bachs not configured" : cta}{isPaid && checkoutReady !== true ? <LockKeyhole size={14} /> : <ArrowRight size={15} />}</button></article>;
}

function AuthModal({ mode, setMode, onSubmit, busy }) {
  return <div className="overlay auth-overlay" onMouseDown={(event) => event.target === event.currentTarget && setMode("")}><section className="auth-card"><button className="modal-close" onClick={() => setMode("")} aria-label="Close"><X size={19} /></button><a className="brand-lockup brand-dark" href="#"><span className="brand-mark">w.</span><span>wake-up call</span></a><span className="section-overline">{mode === "register" ? "YOUR NEXT GOOD IDEA" : "GOOD TO SEE YOU"}</span><h2>{mode === "register" ? "Make every visit count." : "Welcome back."}</h2><p>{mode === "register" ? "Create your free workspace. No card, no code, no pressure." : "Sign in to pick up where you left off."}</p><form onSubmit={onSubmit} className="form-stack">{mode === "register" && <Field label="Your name"><input name="name" autoComplete="name" placeholder="Avery Lane" required /></Field>}<Field label="Email address"><input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></Field><Field label="Password"><input name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={12} placeholder="At least 12 characters" required /></Field><button className="button button-dark button-full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : null}{mode === "register" ? "Create your account" : "Log in"}<ArrowRight size={16} /></button></form><div className="auth-switch">{mode === "register" ? "Already have an account?" : "New to Wake-up Call?"}<button onClick={() => setMode(mode === "register" ? "login" : "register")}>{mode === "register" ? "Log in" : "Create account"}</button></div><small className="auth-legal">By continuing, you agree to use visitor data responsibly and only with consent.</small></section></div>;
}

function AuthPage({ page, mode, onModeChange, onSubmit, busy }) {
  const isRecovery = ["forgotPassword", "resetPassword", "verifyEmail"].includes(page);
  const recoveryCopy = {
    forgotPassword: ["Password reset", "Password reset email is not configured yet. Contact support and we’ll help you recover access."],
    resetPassword: ["Choose a new password", "Secure reset links are not available yet because password recovery is not configured."],
    verifyEmail: ["Email verification", "Email verification is not enabled yet. You can continue using the account created with your email and password."],
  };
  return <main className="auth-page">
    <a className="auth-back-home" href={pagePaths.home}><ArrowLeft size={15} /> Back to Wake-up Call</a>
    <section className="auth-card auth-page-card">
      <a className="brand-lockup brand-dark" href={pagePaths.home}><span className="brand-mark">w.</span><span>wake-up call</span></a>
      {isRecovery ? <>
        <span className="section-overline">ACCOUNT ACCESS</span><h1>{recoveryCopy[page][0]}</h1><p>{recoveryCopy[page][1]}</p>
        <a className="button button-dark button-full" href="mailto:support@wakeupcall.app?subject=Account%20access">Contact support <Mail size={15} /></a>
      </> : <>
        <span className="section-overline">{mode === "register" ? "YOUR NEXT GOOD IDEA" : "GOOD TO SEE YOU"}</span>
        <h1>{mode === "register" ? "Make every visit count." : "Welcome back."}</h1>
        <p>{mode === "register" ? "Create your free workspace. No card, no code, no pressure." : "Sign in to pick up where you left off."}</p>
        <form onSubmit={onSubmit} className="form-stack">
          {mode === "register" && <Field label="Your name"><input name="name" autoComplete="name" placeholder="Avery Lane" required /></Field>}
          <Field label="Email address"><input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></Field>
          <Field label="Password"><input name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={12} placeholder="At least 12 characters" required /></Field>
          {mode === "login" && <a className="auth-help-link" href={pagePaths.forgotPassword}>Forgot your password?</a>}
          <button className="button button-dark button-full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : null}{mode === "register" ? "Create your account" : "Log in"}<ArrowRight size={16} /></button>
        </form>
        <div className="auth-switch">{mode === "register" ? "Already have an account?" : "New to Wake-up Call?"}<button onClick={() => onModeChange(mode === "register" ? "login" : "register")}>{mode === "register" ? "Log in" : "Create account"}</button></div>
        <small className="auth-legal">By continuing, you agree to use visitor data responsibly and only with consent.</small>
      </>}
    </section>
  </main>;
}

function Field({ label, children, hint }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function Metric({ label, value, icon: Icon, change, tint }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tint}`}><Icon size={17} /></span></div><div className="metric-value">{number(value)}</div><div className="metric-change"><span>{change}</span></div></div>;
}

function PanelHead({ title, subtitle, action }) {
  return <div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function ChartEmpty({ message }) {
  return <div className="chart-placeholder"><div className="chart-grid-lines"><i /><i /><i /><i /></div><div className="chart-empty-content"><span><BarChart3 size={20} /></span><b>No chart data yet</b><small>{message}</small></div><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div>;
}

function CampaignRow({ campaign }) {
  return <div className="compact-campaign-row"><span className={`campaign-symbol ${campaign.status}`}><Zap size={14} /></span><div className="campaign-row-copy"><strong>{campaign.name}</strong><small>{campaign.config?.type || campaign.format || "modal"} · {campaign.status}</small></div><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span></div>;
}

function ActivityRow({ event }) {
  const label = event.source === "lead" ? "New contact captured" : ({ impression: "Popup viewed", click: "Popup clicked", conversion: "A conversion" }[event.type] || "Visitor activity");
  return <div className="activity-row"><span className={`activity-icon ${event.source === "lead" ? "activity-lead" : ""}`}>{event.source === "lead" ? <Mail size={14} /> : <MousePointer2 size={14} />}</span><div><b>{label}</b><small>{event.campaignName || "Campaign"} · {relativeTime(event.createdAt)}</small></div><ChevronRight size={14} /></div>;
}

function EmptyState({ icon: Icon, title, text, action, onClick }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={20} /></div><strong>{title}</strong><p>{text}</p>{action && <button className="button button-outline button-small" onClick={onClick}>{action} <ArrowRight size={14} /></button>}</div>;
}

function Campaigns({ campaigns, websites, activeWebsite, setActiveWebsite, onCreate, onEdit, onToggle, onDelete }) {
  const [query, setQuery] = useState("");
  const filtered = campaigns.filter((campaign) => (!activeWebsite || campaign.websiteId === activeWebsite) && campaign.name.toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="page-heading"><div><div className="section-overline">MAKE A LITTLE NOISE</div><h1>All popups</h1><p>Design, publish, and learn from your website popups.</p></div><button className="button button-dark" onClick={onCreate}><Plus size={16} /> New popup</button></div>
    <div className="toolbar"><div className="search-field"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a popup…" aria-label="Search campaigns" /><span>⌘ K</span></div><label className="select-wrap"><span className="sr-only">Filter by website</span><select value={activeWebsite} onChange={(event) => setActiveWebsite(event.target.value)}><option value="">All websites</option>{websites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}</select><ChevronDown size={14} /></label><span className="toolbar-count">{filtered.length} {filtered.length === 1 ? "popup" : "popups"}</span></div>
    <section className="panel table-panel"><div className="campaign-table-head"><span>CAMPAIGN</span><span>WEBSITE</span><span>FORMAT</span><span>STATUS</span><span>UPDATED</span><span /></div>{filtered.length ? filtered.map((campaign) => <div className="campaign-table-row" key={campaign.id}><button className="campaign-name-cell" onClick={() => onEdit(campaign)}><span className="campaign-symbol"><Zap size={15} /></span><span><b>{campaign.name}</b><small>{campaign.headline || campaign.content?.title || "No headline yet"}</small></span></button><span className="table-cell-text">{websites.find((site) => site.id === campaign.websiteId)?.name || "—"}</span><span className="format-badge">{campaign.config?.type || campaign.format || "modal"}</span><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span><span className="table-cell-muted">{relativeTime(campaign.updated_at || campaign.updatedAt)}</span><div className="row-actions"><button title={campaign.status === "published" ? "Pause popup" : "Publish popup"} onClick={() => onToggle(campaign)}><Rocket size={15} /></button><button title="Edit popup" onClick={() => onEdit(campaign)}><Settings2 size={15} /></button><button title="Delete popup" onClick={() => onDelete(campaign)}><Trash2 size={15} /></button></div></div>) : <EmptyState icon={Zap} title={query ? "No popups found" : "Your canvas is clear"} text={query ? "Try a different search." : "A great campaign starts with a good idea. Choose a template or start fresh."} action={!query ? "Create your first popup" : null} onClick={onCreate} />}</section>
    <div className="inline-note"><ShieldCheck size={16} /><span>Campaigns only appear on the domains connected to their website.</span></div>
  </>;
}

function Websites({ websites, activeWebsite, setActiveWebsite, onCreate }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">YOUR CONNECTED SITES</div><h1>My websites</h1><p>Manage the domains where your campaigns appear.</p></div><button className="button button-dark" onClick={onCreate}><Plus size={16} /> Add website</button></div>
    {websites.length ? <section className="panel website-list-panel"><PanelHead title="Connected websites" subtitle={`${websites.length} website${websites.length === 1 ? "" : "s"}`} />{websites.map((website) => <button key={website.id} className={`website-select-row ${activeWebsite === website.id ? "selected" : ""}`} onClick={() => setActiveWebsite(website.id)}><span className="website-favicon"><Globe2 size={16} /></span><span><b>{website.name}</b><small>{website.domains?.join(", ")}</small></span><span className="website-list-action">Details <ChevronRight size={14} /></span></button>)}</section> : <section className="panel empty-websites"><EmptyState icon={Globe2} title="Your first website is one small step away" text="Connect a domain to get a unique installation snippet and begin publishing campaigns." action="Connect a website" onClick={onCreate} /></section>}
    <div className="platform-strip"><span>PLAYS NICELY WITH</span>{["WordPress", "Shopify", "Webflow", "Wix", "React", "Custom HTML"].map((item) => <span className="platform-chip" key={item}>{item}</span>)}</div>
  </>;
}

function WebsiteDetails({ website, campaigns, onInstall, onCampaigns }) {
  const siteCampaigns = campaigns.filter((campaign) => campaign.websiteId === website?.id);
  return <>
    <div className="page-heading"><div><div className="section-overline">WEBSITE DETAILS</div><h1>{website?.name || "Website not found"}</h1><p>{website?.domains?.join(", ") || "This website may have been removed or belongs to another account."}</p></div><button className="button button-dark" onClick={onInstall} disabled={!website}><Code2 size={15} /> Installation</button></div>
    {website && <>
      <div className="metric-grid"><Metric label="Popups" value={siteCampaigns.length} icon={Zap} change="Campaigns on this website" tint="mint" /><Metric label="Published" value={siteCampaigns.filter((campaign) => campaign.status === "published").length} icon={Rocket} change="Currently active" tint="blue" /><Metric label="Impressions" value={siteCampaigns.reduce((sum, campaign) => sum + Number(campaign.impressions || 0), 0)} icon={Eye} change="Recorded popup views" tint="peach" /><Metric label="Conversions" value={siteCampaigns.reduce((sum, campaign) => sum + Number(campaign.conversions || 0), 0)} icon={Target} change="Recorded actions" tint="lilac" /></div>
      <section className="panel website-detail-card"><PanelHead title="Campaigns on this website" subtitle="Campaign data from your connected site" action={<button className="link-button" onClick={onCampaigns}>View all popups <ArrowRight size={14} /></button>} />{siteCampaigns.length ? siteCampaigns.map((campaign) => <div className="website-campaign-row" key={campaign.id}><span className="campaign-symbol"><Zap size={14} /></span><span><b>{campaign.name}</b><small>{campaign.config?.type || "modal"} · {number(campaign.impressions)} impressions · {number(campaign.conversions)} conversions</small></span><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span></div>) : <EmptyState icon={Zap} title="No popups on this website yet" text="Create a campaign and publish it when the preview looks right." action="Go to popups" onClick={onCampaigns} />}</section>
    </>}
  </>;
}

function Installation({ websites, activeWebsite, setActiveWebsite, installation, copied, onCopy, onCreate }) {
  const site = websites.find((website) => website.id === activeWebsite);
  return <>
    <div className="page-heading"><div><div className="section-overline">INSTALLATION</div><h1>One small script.</h1><p>Connect the SDK to one website, then publish campaigns to it.</p></div>{websites.length > 0 && <label className="select-wrap"><span className="sr-only">Choose website</span><select value={activeWebsite} onChange={(event) => setActiveWebsite(event.target.value)}>{websites.map((website) => <option value={website.id} key={website.id}>{website.name}</option>)}</select><ChevronDown size={14} /></label>}</div>
    {site ? <section className="panel install-panel installation-page"><div className="install-eyebrow"><Code2 size={16} /> {site.name}</div><h2>{site.domains?.join(", ")}</h2><p>Add this unique script before the closing <code>&lt;/body&gt;</code> tag. It works with WordPress, Shopify, Wix, Webflow, React, and custom HTML websites.</p>{installation?.snippet ? <><div className="code-block"><code>{installation.snippet}</code><button onClick={onCopy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy"}</button></div><div className="install-checks"><span><CheckCircle2 size={15} /> Loads asynchronously</span><span><LockKeyhole size={15} /> Domain-verified</span><span><ShieldCheck size={15} /> Consent-aware analytics</span></div><div className="install-guide"><b>After adding the snippet</b><p>Publish your website changes, then create and publish a campaign for this domain. The widget will only serve campaigns for this registered site.</p><a href={pagePaths.docs}>Read the install guide <ArrowRight size={13} /></a></div></> : <div className="install-loading"><LoaderCircle className="spin" size={18} /> Getting your unique snippet…</div>}</section> : <section className="panel empty-websites"><EmptyState icon={Globe2} title="Connect a website first" text="A unique installation snippet is generated after you register a website." action="Add a website" onClick={onCreate} /></section>}
  </>;
}

function WorkspaceTemplates({ onSelect }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">A GOOD PLACE TO START</div><h1>Popup templates</h1><p>Choose a starting point; your design and targeting are editable before publishing.</p></div></div>
    <div className="workspace-template-grid">{templates.map((template) => { const Icon = template.icon; return <article className="workspace-template-card" key={template.label}><div className={`template-choice-icon ${template.color}`}><Icon size={17} /></div><span className="section-overline">{template.category}</span><h2>{template.label}</h2><p>{template.fill.headline}</p><small>{template.fill.format} · {template.fill.trigger.replaceAll("-", " ")}</small><button className="button button-outline" onClick={() => onSelect(template)}>Customize this template <ArrowRight size={14} /></button></article>; })}</div>
  </>;
}

function Onboarding({ websites, campaigns, onPage, onCreate }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">YOUR FIRST GOOD CAMPAIGN</div><h1>Let’s get you set up.</h1><p>Three simple steps from a blank account to a live popup.</p></div></div>
    <section className="onboarding-list">
      <button className={`onboarding-step ${websites.length ? "complete" : ""}`} onClick={() => onPage("websites")}><span>{websites.length ? <Check size={16} /> : "01"}</span><div><b>Connect a website</b><small>{websites.length ? `${websites.length} website connected` : "Add a domain to generate your install snippet."}</small></div><ArrowRight size={16} /></button>
      <button className={`onboarding-step ${campaigns.length ? "complete" : ""}`} onClick={() => onPage("templates")}><span>{campaigns.length ? <Check size={16} /> : "02"}</span><div><b>Choose a popup starting point</b><small>{campaigns.length ? `${campaigns.length} campaign${campaigns.length === 1 ? "" : "s"} created` : "Use a template or start with a blank design."}</small></div><ArrowRight size={16} /></button>
      <button className="onboarding-step" onClick={() => onPage("installation")}><span>03</span><div><b>Install and publish</b><small>Copy your site’s snippet, then publish a campaign.</small></div><ArrowRight size={16} /></button>
    </section>
    {!campaigns.length && <button className="button button-dark onboarding-create" onClick={onCreate}><Plus size={15} /> Create a popup</button>}
  </>;
}

function AIPage({ busy, onGenerate, onOpenEditor }) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const generated = await onGenerate(prompt);
      if (generated) setResult(generated);
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  return <>
    <div className="page-heading"><div><div className="section-overline">A CREATIVE STARTING POINT</div><h1>AI popup assistant</h1><p>Describe your offer and audience. Review generated copy before using it.</p></div></div>
    <section className="panel ai-assistant-card"><form className="settings-form" onSubmit={submit}><Field label="What are you offering, and who is it for?"><textarea rows="4" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="For example: a welcome offer for first-time visitors to my ceramics store" required maxLength={2000} /></Field><button className="button button-dark" disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle className="spin" size={15} /> : <Sparkles size={15} />} Generate popup copy</button></form>{error && <p className="admin-alert">{error}</p>}{result && <div className="ai-result"><span className="section-overline">GENERATED COPY · REVIEW BEFORE PUBLISHING</span><h2>{result.headline}</h2><p>{result.body}</p><b>{result.buttonText}</b><div><button className="button button-outline" onClick={onOpenEditor}>Continue in popup editor <ArrowRight size={14} /></button></div></div>}<p className="inline-note"><ShieldCheck size={15} /> AI generation requires an OpenAI API key configured by the platform owner.</p></section>
  </>;
}

function NotificationsPage() {
  return <div className="page-heading"><div><div className="section-overline">ACCOUNT UPDATES</div><h1>Notifications</h1><p>There are no in-app notification events configured yet. Campaign activity is available in your overview.</p></div></div>;
}

function AccountPlaceholder({ page, entitlement, websites, campaigns, onCheckout, onPortal, busy }) {
  const content = {
    billing: ["Billing", "Manage saved payment methods, invoices, and billing details through the secure Bachs customer portal."],
    subscription: ["Subscription", "Your current entitlement is shown below. Manage subscription options through the secure Bachs customer portal."],
    support: ["Help & support", "Contact support directly for assistance. In-app support ticket management is not configured yet."],
  }[page];
  return <>
    <div className="page-heading"><div><div className="section-overline">ACCOUNT & PLAN</div><h1>{content[0]}</h1><p>{content[1]}</p></div></div>
    {page === "usage" ? <div className="metric-grid"><Metric label="Connected websites" value={websites.length} icon={Globe2} change="Current account total" tint="mint" /><Metric label="Campaigns" value={campaigns.length} icon={Zap} change="Current account total" tint="blue" /></div> : null}
    {page === "subscription" && <section className="panel account-info-card"><span className="section-overline">CURRENT PLAN</span><h2>{entitlement?.plan || "Free"}</h2><p>Status: {entitlement?.status || "active"}</p><button className="button button-dark" onClick={onPortal} disabled={busy}>{busy ? "Opening portal..." : "Manage subscription"} <ExternalLink size={14} /></button><button className="button button-outline" onClick={() => onCheckout("pro")}>Explore Pro <ArrowRight size={14} /></button></section>}
    {page === "billing" && <div className="flex flex-wrap gap-3"><button className="button button-dark" onClick={onPortal} disabled={busy}>{busy ? "Opening portal..." : "Open billing portal"} <ExternalLink size={14} /></button><a className="button button-outline" href="mailto:support@wakeupcall.app?subject=Billing%20question">Contact billing support <Mail size={14} /></a></div>}
    {page === "support" && <a className="button button-dark" href="mailto:support@wakeupcall.app">Email support <Mail size={14} /></a>}
  </>;
}

function AdminPlaceholder({ page, onPage }) {
  const labels = {
    adminTemplates: "Template management",
    adminSubscriptions: "Subscription management",
    adminAnalytics: "Analytics & reports",
    adminIntegrations: "Integration management",
    adminAI: "AI management",
    adminNotifications: "Notifications management",
    adminSupport: "Support management",
    adminMonitoring: "System monitoring",
    adminAudit: "Audit logs",
    adminSettings: "Admin settings",
  };
  return <>
    <div className="page-heading"><div><div className="section-overline">PLATFORM OPERATIONS</div><h1>{labels[page] || "Admin"}</h1><p>This admin section has a dedicated route. Its management actions and data model still need to be implemented.</p></div><span className="data-stamp"><ShieldCheck size={14} /> Restricted</span></div>
  </>;
}

function Integrations({ websites, webhooks, onCreate, onDelete }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">GOOD THINGS, CONNECTED</div><h1>Integrations</h1><p>Send opted-in leads to your tools with secure webhook destinations.</p></div><button className="button button-dark" disabled={!websites.length} onClick={onCreate}><Plus size={16} /> Add webhook</button></div>
    <div className="integration-cards">
      <div className="integration-card"><span className="integration-mark webhook-mark"><Code2 size={19} /></span><div><b>Webhooks</b><p>Send lead and conversion events to your own endpoint.</p><span className="integration-state">{webhooks.length} destination{webhooks.length === 1 ? "" : "s"} configured</span></div></div>
      <div className="integration-card integration-future"><span className="integration-mark email-mark"><Mail size={19} /></span><div><b>Email platforms</b><p>Connect your email marketing tools through your automation platform.</p><span className="integration-state">Use a webhook destination</span></div></div>
      <div className="integration-card integration-future"><span className="integration-mark automation-mark"><Zap size={19} /></span><div><b>Automation</b><p>Use your endpoint to route consented events to existing workflows.</p><span className="integration-state">Endpoint needed</span></div></div>
    </div>
    <section className="panel webhook-panel"><PanelHead title="Webhook destinations" subtitle="HTTPS endpoints you’ve configured" action={<span className="secure-label"><LockKeyhole size={13} /> HTTPS only</span>} />{webhooks.length ? webhooks.map((hook) => <div className="webhook-row" key={hook.id}><span className="hook-status"><span className={hook.active ? "hook-active" : ""} /></span><div><b>{hook.url}</b><small>{hook.events.join(" · ")} · {hook.websiteName}</small></div><span className={`status-pill ${hook.active ? "status-published" : "status-draft"}`}>{hook.active ? "active" : "paused"}</span><button className="icon-button danger-hover" onClick={() => onDelete(hook.id)} aria-label="Delete webhook"><Trash2 size={15} /></button></div>) : <EmptyState icon={Code2} title="No webhook destinations yet" text="Add a secure HTTPS endpoint to route consented lead and conversion events." action={websites.length ? "Add a destination" : null} onClick={onCreate} />}</section>
    <div className="inline-note"><ShieldCheck size={16} /><span>Webhook destinations are stored. Automatic delivery requires a configured event worker.</span></div>
  </>;
}

function Settings({ user, onSave, onPassword, onCheckout, section = "all" }) {
  const [saved, setSaved] = useState(false);
  return <>
    <div className="page-heading"><div><div className="section-overline">YOUR SPACE, YOUR WAY</div><h1>{section === "profile" ? "My profile" : section === "security" ? "Password & security" : "Account settings"}</h1><p>Manage your account and keep it safe.</p></div></div>
    <div className="settings-layout">
      {section !== "security" && <section className="panel settings-card"><PanelHead title="Your profile" subtitle="A little about you" /><form className="settings-form" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); setSaved(await onSave({ name: data.get("name"), email: data.get("email") })); }}><Field label="Name"><input name="name" defaultValue={user.name} required onChange={() => setSaved(false)} /></Field><Field label="Email address"><input type="email" name="email" defaultValue={user.email} required onChange={() => setSaved(false)} /></Field><div className="form-actions"><button className="button button-dark">{saved ? <Check size={15} /> : null} Save changes</button></div></form></section>}
      {section !== "profile" && <section className="panel settings-card"><PanelHead title="Password & security" subtitle="A strong password helps keep your workspace yours" /><form className="settings-form" onSubmit={async (event) => { event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); if (await onPassword({ currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") })) form.reset(); }}><Field label="Current password"><input name="currentPassword" type="password" autoComplete="current-password" required /></Field><Field label="New password" hint="Use at least 12 characters."><input name="newPassword" type="password" minLength={12} autoComplete="new-password" required /></Field><div className="form-actions"><button className="button button-outline">Update password</button></div></form></section>}
      {section === "all" && <section className="panel plan-card"><span className="metric-icon mint"><CreditCard size={18} /></span><div><span className="section-overline">YOUR PLAN</span><h2>Manage your plan</h2><p>Review subscription and usage information, or explore available paid plans.</p><div className="settings-page-links"><a href={pagePaths.billing}>Billing</a><a href={pagePaths.subscription}>Subscription</a><a href={pagePaths.usage}>Usage & limits</a><a href={pagePaths.security}>Password & security</a></div><button className="button button-dark" onClick={() => onCheckout("starter")}>Explore paid plans <ArrowRight size={14} /></button></div></section>}
    </div>
  </>;
}

function Admin({ section: initialSection, onPage }) {
  const [overview, setOverview] = useState(null);
  const [section, setSection] = useState(initialSection === "overview" ? "users" : initialSection || "users");
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const loadAdminData = useCallback(async () => {
    try {
      const [summary, data] = await Promise.all([
        api("/api/admin/overview"),
        api(`/api/admin/${section}?limit=50`),
      ]);
      setOverview(summary);
      setRecords(data.items || summary.recentUsers || summary.recentCampaigns || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [section]);
  useEffect(() => { loadAdminData(); }, [loadAdminData]);
  useEffect(() => { setSection(initialSection === "overview" ? "users" : initialSection || "users"); }, [initialSection]);

  async function changeRole(user) {
    const role = user.role === "admin" ? "user" : "admin";
    if (role === "admin" && !window.confirm(`Grant administrator access to ${user.email}?`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/users/${user.id}`, { method: "PATCH", body: { role } });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const tabs = [
    { key: "users", label: "Users", page: "adminUsers" },
    { key: "sites", label: "Websites", page: "adminWebsites" },
    { key: "campaigns", label: "Popups", page: "adminCampaigns" },
    { key: "payments", label: "Payments", page: "adminPayments" },
  ];
  return <>
    <div className="page-heading"><div><div className="section-overline">PLATFORM OPERATIONS</div><h1>{initialSection === "overview" ? "Admin overview" : section === "users" ? "User management" : section === "sites" ? "Website management" : section === "campaigns" ? "Popup management" : "Payment management"}</h1><p>Operational records across the Wake-up Call platform.</p></div><span className="data-stamp"><ShieldCheck size={14} /> Restricted</span></div>
    {error && <div className="admin-alert"><ShieldCheck size={15} />{error}</div>}
    {overview && <div className="metric-grid">{[["Users", overview.users, Users], ["Websites", overview.websites, Globe2], ["Campaigns", overview.campaigns, Zap], ["Active entitlements", overview.activeEntitlements, CreditCard]].map(([label, value, Icon], index) => <Metric key={label} label={label} value={value} icon={Icon} change="Platform total" tint={["mint", "blue", "peach", "lilac"][index]} />)}</div>}
    <div className="admin-tabs"><button className={window.location.pathname === pagePaths.admin ? "selected" : ""} onClick={() => onPage("admin")}>Overview</button>{tabs.map((tab) => <button key={tab.key} className={section === tab.key && window.location.pathname !== pagePaths.admin ? "selected" : ""} onClick={() => onPage(tab.page)}>{tab.label}</button>)}</div>
    {!overview && !error ? <div className="panel loading-panel"><LoaderCircle className="spin" size={19} /> Loading secure platform data…</div> : <section className="panel admin-table">
      {section === "users" && <><div className="admin-table-head"><span>ACCOUNT</span><span>ROLE</span><span>CREATED</span><span /></div>{records.map((record) => <div className="admin-table-row" key={record.id}><span><b>{record.name || record.email}</b><small>{record.email}</small></span><span className="format-badge">{record.role}</span><span>{relativeTime(record.createdAt)}</span><button className="button button-outline button-small" disabled={busy} onClick={() => changeRole(record)}>{record.role === "admin" ? "Remove admin" : "Make admin"}</button></div>)}</>}
      {section === "sites" && <><div className="admin-table-head"><span>WEBSITE</span><span>OWNER</span><span>DOMAINS</span><span>CREATED</span></div>{records.map((record) => <div className="admin-table-row" key={record.id}><b>{record.name}</b><span>{record.ownerEmail}</span><span>{record.domains?.join(", ")}</span><span>{relativeTime(record.created_at || record.createdAt)}</span></div>)}</>}
      {section === "campaigns" && <><div className="admin-table-head"><span>CAMPAIGN</span><span>OWNER</span><span>WEBSITE</span><span>STATUS</span></div>{records.map((record) => <div className="admin-table-row" key={record.id}><span><b>{record.name}</b><small>{record.headline}</small></span><span>{record.ownerEmail}</span><span>{record.websiteName}</span><span className={`status-pill status-${record.status}`}>{record.status}</span></div>)}</>}
      {section === "payments" && <><p className="admin-table-note">Only processor-confirmed updates are payment outcomes.</p><div className="admin-table-head"><span>ACCOUNT</span><span>PLAN</span><span>CHECKOUT STATUS</span><span>CREATED</span></div>{records.map((record) => <div className="admin-table-row" key={record.id}><b>{record.email}</b><span className="format-badge">{record.plan}</span><span>{record.status}</span><span>{relativeTime(record.createdAt)}</span></div>)}</>}
      {section === "activity" && <><div className="admin-table-head"><span>ACTIVITY</span><span>SOURCE</span><span>ENTITY</span><span>WHEN</span></div>{records.map((record) => <div className="admin-table-row" key={record.id}><span><b>{record.type}</b><small>{record.actorEmail || "Visitor or system"}</small></span><span>{record.source}</span><span>{record.entityType}</span><span>{relativeTime(record.createdAt)}</span></div>)}</>}
      {!records.length && <EmptyState icon={FileText} title="Nothing to show" text="There are no records in this section yet." />}
    </section>}
  </>;
}

const popupFontFamilies = Object.assign(Object.create(null), {
  serif: 'Georgia, "Times New Roman", serif',
  rounded: '"Trebuchet MS", "Arial Rounded MT Bold", sans-serif',
  sans: '"Inter", system-ui, sans-serif',
  mono: '"DM Mono", "Courier New", monospace',
});

function BuilderModal({ value, setValue, websites, activeWebsite, setActiveWebsite, editing, onClose, onSave, onAI, busy }) {
  const [tab, setTab] = useState("design");
  const [interactionType, setInteractionType] = useState(value.interaction?.type || "");
  const [draggingBlock, setDraggingBlock] = useState("");
  const update = (key, next) => setValue((current) => ({ ...current, [key]: next }));
  const updateInteraction = (key, next) => update("interaction", { ...value.interaction, [key]: next });
  const toggleDevice = (device) => update("devices", value.devices.includes(device) ? value.devices.filter((item) => item !== device) : [...value.devices, device]);
  const reorderBlock = (target) => {
    if (!draggingBlock || draggingBlock === target) return;
    setValue((current) => {
      const blocks = [...(current.blocks || defaultPopup.blocks)];
      const from = blocks.indexOf(draggingBlock);
      const to = blocks.indexOf(target);
      if (from < 0 || to < 0) return current;
      blocks.splice(from, 1);
      blocks.splice(to, 0, draggingBlock);
      return { ...current, blocks };
    });
    setDraggingBlock("");
  };
  const moveBlock = (block, direction) => {
    setValue((current) => {
      const blocks = [...(current.blocks || defaultPopup.blocks)];
      const index = blocks.indexOf(block);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= blocks.length) return current;
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...current, blocks };
    });
  };
  const visibleBlocks = [
    "title",
    ...(value.body ? ["body"] : []),
    ...(value.interaction ? ["interaction"] : []),
    ...(value.formEnabled ? ["form"] : []),
    ...(!value.formEnabled && value.buttonText ? ["button"] : []),
  ];
  const blockOrder = [
    ...(value.blocks || defaultPopup.blocks).filter((block) => visibleBlocks.includes(block)),
    ...visibleBlocks.filter((block) => !(value.blocks || defaultPopup.blocks).includes(block)),
  ];
  const colorOptions = ["#214d3a", "#183c52", "#bf6046", "#30283b", "#18241f"];
  return <div className="overlay builder-overlay"><section className="builder-modal">
    <header className="builder-topbar"><button className="builder-back" onClick={onClose}><ArrowLeft size={16} /> Back</button><div className="builder-title"><span className="builder-title-mark"><Zap size={15} /></span><input aria-label="Campaign name" value={value.name} onChange={(event) => update("name", event.target.value)} /><span className="draft-tag">{editing ? editing.status.toUpperCase() : "DRAFT"}</span></div><div className="builder-top-actions"><button className="button button-outline button-small" onClick={() => onSave(false)} disabled={busy}>Save draft</button><button className="button button-dark button-small" onClick={() => onSave(true)} disabled={busy}>{busy ? <LoaderCircle className="spin" size={15} /> : <Rocket size={15} />} Publish</button><button className="icon-button" onClick={onClose} aria-label="Close builder"><X size={19} /></button></div></header>
    <div className="builder-body"><aside className="builder-sidebar"><div className="builder-tabs"><button className={tab === "design" ? "active" : ""} onClick={() => setTab("design")}><Sparkles size={15} /> Design</button><button className={tab === "targeting" ? "active" : ""} onClick={() => setTab("targeting")}><Target size={15} /> Targeting</button></div>{tab === "design" ? <div className="builder-controls">
      {!editing && <div className="builder-section"><span className="control-label">START WITH A TEMPLATE</span><div className="template-picker">{templates.map((template) => { const palette = template.palette; return <button key={template.label} className="template-choice" onClick={() => setValue((current) => ({ ...current, ...template.fill, theme: { ...template.fill.theme } }))}><span className="template-choice-icon" style={{ backgroundColor: palette.soft, color: palette.ink }}>{template.emoji}</span><span><b>{template.label}</b><small>{template.category} · {template.font}</small></span><ChevronRight size={14} /></button>; })}</div></div>}
      <div className="builder-section"><span className="control-label">FORMAT</span><div className="format-options">{[["modal", "Modal"], ["slide-in", "Slide-in"], ["toast", "Floating"], ["announcement", "Bar"], ["fullscreen", "Full screen"]].map(([key, label]) => <button key={key} className={value.format === key ? "selected" : ""} onClick={() => update("format", key)}>{label}</button>)}</div></div>
      <div className="builder-section"><span className="control-label">YOUR MESSAGE</span><Field label="Headline"><input value={value.headline} maxLength={160} onChange={(event) => update("headline", event.target.value)} /></Field><Field label="Supporting text"><textarea rows={3} maxLength={2000} value={value.body} onChange={(event) => update("body", event.target.value)} /></Field><div className="builder-two-fields"><Field label="Button label"><input value={value.buttonText} maxLength={80} onChange={(event) => update("buttonText", event.target.value)} /></Field><Field label="Button link"><input value={value.buttonUrl} placeholder="https://…" onChange={(event) => update("buttonUrl", event.target.value)} /></Field></div><label className="switch-row"><span><b>Collect email addresses</b><small>Ask visitors to opt in first.</small></span><input type="checkbox" checked={value.formEnabled} onChange={(event) => update("formEnabled", event.target.checked)} /><i /></label></div>
      <div className="builder-section">
        <span className="control-label">YOUR COLORS & TYPE</span>
        <div className="color-options">
          {colorOptions.map((color) => (
            <button
              key={color}
              style={{ "--swatch": color }}
              aria-label={`Set accent color ${color}`}
              className={value.theme.accent === color ? "selected" : ""}
              onClick={() => update("theme", { ...value.theme, accent: color })}
            >
              {value.theme.accent === color && <Check size={13} />}
            </button>
          ))}
          <input
            type="color"
            value={value.theme.accent}
            aria-label="Custom accent color"
            onChange={(event) => update("theme", { ...value.theme, accent: event.target.value })}
          />
        </div>
        <Field label="Popup font">
          <select
            value={popupFontFamilies[value.theme.font] ? value.theme.font : "sans"}
            onChange={(event) => update("theme", { ...value.theme, font: event.target.value })}
          >
            <option value="sans">Clean sans</option>
            <option value="serif">Editorial serif</option>
            <option value="rounded">Friendly rounded</option>
            <option value="mono">Modern mono</option>
          </select>
        </Field>
      </div>
      <div className="builder-section">
        <span className="control-label">ADD A LITTLE INTERACTION</span>
        <div className="interaction-picker">{["spin-to-win", "scratch-card", "quiz", "poll", "discount-reveal"].map((type) => <button key={type} className={interactionType === type ? "selected" : ""} onClick={() => { const next = interactionType === type ? "" : type; setInteractionType(next); update("interaction", next ? { type: next, prompt: "Make it your moment", options: ["First choice", "Second choice"], revealText: "Thanks for playing!", buttonText: "Let’s go" } : undefined); }}>{type.replaceAll("-", " ")}</button>)}</div>
        {value.interaction && <>
          <Field label="Interaction prompt"><input maxLength={500} value={value.interaction.prompt || ""} onChange={(event) => updateInteraction("prompt", event.target.value)} /></Field>
          {["spin-to-win", "quiz", "poll"].includes(value.interaction.type) && <Field label="Choices" hint="One choice per line."><textarea rows={3} value={(value.interaction.options || []).join("\n")} onChange={(event) => updateInteraction("options", event.target.value.split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 10))} /></Field>}
          {["scratch-card", "discount-reveal"].includes(value.interaction.type) && <Field label="Reveal message"><input maxLength={500} value={value.interaction.revealText || ""} onChange={(event) => updateInteraction("revealText", event.target.value)} /></Field>}
          {value.interaction.type === "discount-reveal" && <Field label="Discount code"><input maxLength={80} value={value.interaction.discountCode || ""} onChange={(event) => updateInteraction("discountCode", event.target.value)} /></Field>}
          <Field label="Interaction button"><input maxLength={80} value={value.interaction.buttonText || ""} onChange={(event) => updateInteraction("buttonText", event.target.value)} /></Field>
        </>}
      </div>
      <button className="ai-button" onClick={onAI} disabled={busy}><Sparkles size={15} /> Generate copy with AI <span>OPTIONAL</span></button>
    </div> : <div className="builder-controls">
      <div className="builder-section">
        <span className="control-label">WHEN TO SHOW</span>
        <Field label="Visitor behavior"><select value={value.trigger} onChange={(event) => update("trigger", event.target.value)}>{[["delay", "After a time delay"], ["scroll", "After scrolling"], ["click", "When an element is clicked"], ["exit-intent", "When they’re about to leave"], ["inactivity", "After inactivity"], ["returning", "Returning visitors"]].map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></Field>
        {value.trigger === "delay" && <Field label="Wait (seconds)"><input type="number" min="0" max="600" value={value.delay} onChange={(event) => update("delay", event.target.value)} /></Field>}
        {value.trigger === "scroll" && <Field label="Scroll depth (%)"><input type="number" min="1" max="100" value={value.scrollDepth} onChange={(event) => update("scrollDepth", event.target.value)} /></Field>}
        {value.trigger === "click" && <Field label="Element CSS selector" hint="Ask your developer for the selector, for example #newsletter-button."><input value={value.clickSelector} placeholder="#newsletter-button" onChange={(event) => update("clickSelector", event.target.value)} /></Field>}
        {value.trigger === "inactivity" && <Field label="Inactive for (seconds)"><input type="number" min="1" max="3600" value={Math.round(value.inactivityMs / 1000)} onChange={(event) => update("inactivityMs", (Number(event.target.value) || 30) * 1000)} /></Field>}
        <Field label="Show again"><select value={value.frequency} onChange={(event) => update("frequency", event.target.value)}><option value="session">Once per session</option><option value="daily">Once per day</option><option value="always">Every visit</option></select></Field>
      </div>
      <div className="builder-section">
        <span className="control-label">WHERE TO SHOW</span>
        <Field label="Include page paths" hint="One path per line. Leave empty to include all pages."><textarea rows={3} value={value.urlRules.join("\n")} placeholder="/collections/*" onChange={(event) => update("urlRules", event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))} /></Field>
        <span className="control-label target-devices-label">DEVICES</span>
        {["desktop", "mobile", "tablet"].map((device) => <label className="check-row" key={device}><input type="checkbox" checked={value.devices.includes(device)} onChange={() => toggleDevice(device)} /><span>{device[0].toUpperCase() + device.slice(1)}</span></label>)}
      </div>
      <div className="targeting-note"><ShieldCheck size={16} /><p>Your rules are checked on each visit. Campaigns only run on domains connected to this website.</p></div>
    </div>}</aside>
    <div className="builder-preview-area"><div className="preview-toolbar"><div><span className="preview-dot" /><b>Live preview</b><small>Drag blocks to rearrange</small></div><select value={activeWebsite} onChange={(event) => setActiveWebsite(event.target.value)} aria-label="Preview website">{websites.map((site) => <option value={site.id} key={site.id}>{site.name}</option>)}</select></div><div className="preview-browser"><div className="preview-browser-bar"><span><i /><i /><i /></span><div>{websites.find((site) => site.id === activeWebsite)?.domains?.[0] || "your-website.com"}</div><span><ExternalLink size={13} /></span></div><div className={`preview-site format-${value.format}`}><div className="preview-site-header"><b>YOUR BRAND</b><span>Shop &nbsp;&nbsp; About &nbsp;&nbsp; Search</span></div><div className="preview-site-content"><span>THE NEW COLLECTION</span><h3>Made for the<br />everyday moments.</h3><span className="sample-link">Explore the edit</span></div><div className={`preview-popup preview-popup-${value.format}`} style={{ "--accent": value.theme.accent, "--preview-background": value.theme.background, "--preview-color": value.theme.color, "--preview-soft": value.theme.soft || "#eef3e8", fontFamily: popupFontFamilies[value.theme.font] || popupFontFamilies.sans }}><span className="preview-close" aria-hidden="true"><X size={14} /></span><div className="preview-pop-icon">{value.theme.emoji || "✨"}</div><span className="preview-kicker">A LITTLE SOMETHING FOR YOU</span>{blockOrder.map((block) => <div key={block} className={`preview-block preview-block-${block} ${draggingBlock === block ? "dragging" : ""}`} draggable onDragStart={() => setDraggingBlock(block)} onDragEnd={() => setDraggingBlock("")} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderBlock(block); }}><span className="block-grip" aria-hidden="true">⠿</span><span className="block-controls"><button type="button" aria-label={`Move ${block} up`} onClick={() => moveBlock(block, -1)}><ChevronUp size={11} /></button><button type="button" aria-label={`Move ${block} down`} onClick={() => moveBlock(block, 1)}><ChevronDown size={11} /></button></span>{block === "title" && <h3>{value.headline || "Your thoughtful headline goes here."}</h3>}{block === "body" && <p>{value.body}</p>}{block === "interaction" && <div className="preview-interaction"><Sparkles size={13} /> {value.interaction.type.replaceAll("-", " ")} · {value.interaction.prompt}</div>}{block === "form" && <div className="preview-form"><input placeholder="Your email address" disabled /><span className="preview-action">{value.buttonText || "Submit"} <ArrowRight size={13} /></span><small>☐ I agree to be contacted about this request.</small></div>}{block === "button" && <span className="preview-action">{value.buttonText} <ArrowRight size={13} /></span>}</div>)}<small className="preview-footnote">No noise. Just the good stuff.</small></div></div><div className="preview-caption"><Eye size={14} /> This is a preview. Your real popup will follow your display rules.</div></div></div>
    </div>
  </section></div>;
}

function WebsiteModal({ onSubmit, onClose, busy }) {
  return <Modal title="Connect a website" eyebrow="ONE SMALL SCRIPT" onClose={onClose}><p className="modal-description">Tell us where your popups will live. We’ll make a unique install snippet just for this domain.</p><form className="form-stack" onSubmit={onSubmit}><Field label="Website name"><input name="name" placeholder="The Good Kind" required maxLength={100} /></Field><Field label="Website URL" hint="Add the main domain. You can connect up to 20 domains later."><input name="url" type="url" placeholder="https://thegoodkind.co" required /></Field><div className="modal-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />} Connect website</button></div></form></Modal>;
}

function WebhookModal({ websites, onSubmit, onClose, busy }) {
  return <Modal title="Add a webhook" eyebrow="A GOOD CONNECTION" onClose={onClose}><p className="modal-description">Send consented lead and conversion events to an HTTPS endpoint you control.</p><form className="form-stack" onSubmit={onSubmit}><Field label="Website"><select name="websiteId" required>{websites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}</select></Field><Field label="HTTPS endpoint"><input name="url" type="url" placeholder="https://api.yoursite.com/events" required /></Field><div className="webhook-event-picks"><span><CheckCircle2 size={14} /> Lead created</span><span><CheckCircle2 size={14} /> Campaign conversion</span></div><div className="inline-note"><LockKeyhole size={15} /><span>Only public HTTPS endpoints are accepted. Delivery is dependent on the configured event worker.</span></div><div className="modal-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />} Save endpoint</button></div></form></Modal>;
}

function VariantModal({ campaigns, onSubmit, onClose, busy }) {
  const first = campaigns[0];
  return <Modal title="Try another version" eyebrow="SMALL CHANGE, REAL SIGNAL" onClose={onClose}><p className="modal-description">Change one thing at a time. Your original stays untouched while real visitors compare both versions.</p>{campaigns.length ? <form className="form-stack" onSubmit={onSubmit}><Field label="Campaign"><select name="campaignId" defaultValue={first?.id}>{campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select></Field><Field label="Version name"><input name="name" placeholder="A little more playful" required maxLength={100} /></Field><Field label="New headline"><input name="headline" placeholder="A different way to say it" required maxLength={160} /></Field><Field label="Supporting text"><textarea name="body" rows={2} placeholder="What changes in this version?" maxLength={2000} /></Field><Field label="Button label"><input name="buttonText" placeholder="Shop the edit" maxLength={80} /></Field><Field label="Traffic share (%)"><input name="weight" type="number" min="1" max="99" defaultValue="50" /></Field><div className="modal-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Activity size={15} />} Create variant</button></div></form> : <EmptyState icon={Activity} title="Publish a campaign first" text="A/B tests need a published campaign to compare against." />}</Modal>;
}

function Modal({ title, eyebrow, onClose, children }) {
  return <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card"><button className="modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button><span className="section-overline">{eyebrow}</span><h2>{title}</h2>{children}</section></div>;
}

function Toast({ message, onClose }) {
  return <div className="toast" role="status"><span className="toast-mark"><Check size={14} /></span><span>{message}</span><button onClick={onClose} aria-label="Dismiss"><X size={15} /></button></div>;
}

export default App;