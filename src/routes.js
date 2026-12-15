import {
  Activity, BarChart3, Code2, FileText, Globe2, LayoutDashboard,
  Settings2, ShieldCheck, Sparkles, Users, Zap,
} from "lucide-react";

export const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "campaigns", label: "All popups", icon: Zap },
  { id: "websites", label: "Websites", icon: Globe2 },
  { id: "audience", label: "Audience", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "experiments", label: "A/B tests", icon: Activity },
];
export const secondaryNavigation = [
  { id: "integrations", label: "Integrations", icon: Code2 },
  { id: "settings", label: "Settings", icon: Settings2 },
];
export const toolNavigation = [
  { id: "workspaceTemplates", label: "Templates", icon: FileText },
  { id: "ai", label: "AI assistant", icon: Sparkles },
];
export const pagePaths = {
  home: "/", features: "/features", templates: "/templates", pricing: "/pricing",
  integrationsPublic: "/integrations", contact: "/contact", about: "/about",
  docs: "/docs", faq: "/faq", signup: "/signup", login: "/login",
  forgotPassword: "/forgot-password", resetPassword: "/reset-password",
  verifyEmail: "/verify-email", onboarding: "/app/onboarding",
  workspaceTemplates: "/app/templates", overview: "/app", campaigns: "/app/popups",
  editor: "/app/popups/new", websites: "/app/websites", websiteDetails: "/app/website",
  installation: "/app/installation", audience: "/app/leads", analytics: "/app/analytics",
  experiments: "/app/ab-testing", integrations: "/app/integrations", ai: "/app/ai",
  notifications: "/app/notifications", profile: "/app/profile", settings: "/app/settings",
  security: "/app/security", billing: "/app/billing", subscription: "/app/subscription",
  usage: "/app/usage", support: "/app/support", admin: "/admin/overview",
  adminUsers: "/admin/users", adminWebsites: "/admin/websites",
  adminCampaigns: "/admin/popups", adminTemplates: "/admin/templates",
  adminSubscriptions: "/admin/subscriptions", adminPayments: "/admin/payments",
  adminAnalytics: "/admin/analytics", adminIntegrations: "/admin/integrations",
  adminAI: "/admin/ai", adminNotifications: "/admin/notifications",
  adminSupport: "/admin/support", adminMonitoring: "/admin/monitoring",
  adminAudit: "/admin/audit-logs", adminSettings: "/admin/settings",
};
export const publicPages = new Set([
  "home", "features", "templates", "pricing", "integrationsPublic",
  "contact", "about", "docs", "faq",
]);
export const authPages = new Set(["signup", "login", "forgotPassword", "resetPassword", "verifyEmail"]);
export const routeTitles = {
  home: "Home", features: "Features", templates: "Templates", pricing: "Pricing",
  integrationsPublic: "Integrations", contact: "Contact", about: "About",
  docs: "Documentation", faq: "FAQ", signup: "Sign up", login: "Log in",
  forgotPassword: "Forgot password", resetPassword: "Reset password",
  verifyEmail: "Email verification", overview: "Overview", campaigns: "Popups",
  editor: "Popup editor", websites: "My websites", websiteDetails: "Website details",
  installation: "Installation", audience: "Leads", analytics: "Campaign analytics",
  experiments: "A/B testing", integrations: "Integrations", workspaceTemplates: "Templates",
  ai: "AI assistant", notifications: "Notifications", profile: "My profile",
  settings: "Account settings", security: "Password & security", billing: "Billing",
  subscription: "Subscription", usage: "Usage & limits", support: "Help & support",
  onboarding: "Onboarding", admin: "Admin overview", adminUsers: "User management",
  adminWebsites: "Website management", adminCampaigns: "Popup management",
  adminTemplates: "Template management", adminSubscriptions: "Subscription management",
  adminPayments: "Payment management", adminAnalytics: "Analytics & reports",
  adminIntegrations: "Integration management", adminAI: "AI management",
  adminNotifications: "Notifications management", adminSupport: "Support management",
  adminMonitoring: "System monitoring", adminAudit: "Audit logs", adminSettings: "Admin settings",
};
export const adminPages = new Set([
  "admin", "adminUsers", "adminWebsites", "adminCampaigns", "adminTemplates",
  "adminSubscriptions", "adminPayments", "adminAnalytics", "adminIntegrations",
  "adminAI", "adminNotifications", "adminSupport", "adminMonitoring", "adminAudit", "adminSettings",
]);
export const adminNavigation = [
  ["admin", "Overview"], ["adminUsers", "Users"], ["adminWebsites", "Websites"],
  ["adminCampaigns", "Popups"], ["adminTemplates", "Templates"],
  ["adminSubscriptions", "Subscriptions"], ["adminPayments", "Payments"],
  ["adminAnalytics", "Analytics"], ["adminIntegrations", "Integrations"],
  ["adminAI", "AI"], ["adminNotifications", "Notifications"],
  ["adminSupport", "Support"], ["adminMonitoring", "Monitoring"],
  ["adminAudit", "Audit logs"], ["adminSettings", "Settings"],
];

export function resolveRoute(pathname, search = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  const fixed = Object.entries(pagePaths).find(([, routePath]) => routePath === path);
  if (fixed) {
    const params = path === pagePaths.installation
      ? { websiteId: new URLSearchParams(search).get("website") || "" }
      : {};
    return { page: fixed[0], path, params };
  }
  const websiteMatch = path.match(/^\/app\/website\/([^/]+)$/);
  if (websiteMatch) return { page: "websiteDetails", path, params: { websiteId: decodeURIComponent(websiteMatch[1]) } };
  const campaignMatch = path.match(/^\/app\/popups\/([^/]+)\/edit$/);
  if (campaignMatch) return { page: "editor", path, params: { campaignId: decodeURIComponent(campaignMatch[1]) } };
  if (path === "/app/overview") return { page: "overview", path, params: {} };
  if (path === "/app/account") return { page: "settings", path, params: {} };
  if (path === "/admin") return { page: "admin", path, params: {} };
  return { page: "home", path, params: {} };
}
