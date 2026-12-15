import { ArrowRight, BarChart3, CreditCard, Eye, Globe2, Users, Zap } from "lucide-react";
import { number } from "../../components/Shared.jsx";

const usageItems = [
  { key: "websites", label: "Connected websites", detail: "Domains linked to your workspace", icon: Globe2, tint: "mint", page: "websites" },
  { key: "campaigns", label: "Popup campaigns", detail: "Draft, paused, and published popups", icon: Zap, tint: "blue", page: "campaigns" },
  { key: "published", label: "Published campaigns", detail: "Popups currently live on your sites", icon: BarChart3, tint: "peach", page: "campaigns" },
  { key: "impressions", label: "Impressions recorded", detail: "Consent-based popup views", icon: Eye, tint: "blue", page: "analytics" },
  { key: "leads", label: "Contacts captured", detail: "Visitors who opted in through your forms", icon: Users, tint: "lilac", page: "audience" },
];

export default function UsagePage({ entitlement, websites, campaigns, counts, onPage }) {
  const activeCampaigns = campaigns.filter((campaign) => campaign.status === "published").length;
  const values = {
    websites: websites.length,
    campaigns: campaigns.length,
    published: activeCampaigns,
    impressions: counts.impressions,
    leads: counts.leads,
  };
  const plan = entitlement?.plan || "Free";
  const status = entitlement?.status || "active";

  return (
    <div className="usage-page">
      <header className="usage-heading">
        <div>
          <span className="section-overline">YOUR WORKSPACE, CLEARLY</span>
          <h1>Usage &amp; limits</h1>
          <p>A transparent view of what your workspace is using today.</p>
        </div>
        <button className="button button-outline" onClick={() => onPage("billing")}>
          <CreditCard size={16} /> Billing details
        </button>
      </header>

      <section className="usage-plan-card">
        <span className="usage-plan-icon"><Zap size={20} /></span>
        <div className="usage-plan-copy">
          <span className="section-overline">CURRENT PLAN</span>
          <h2>{plan} plan</h2>
          <p>Your workspace plan is {status}. Usage totals below reflect current account records.</p>
        </div>
        <span className={`usage-status usage-status-${status}`}>{status}</span>
      </section>

      <section className="usage-section">
        <div className="usage-section-heading">
          <div>
            <h2>Workspace activity</h2>
            <p>Live totals from your connected sites and campaigns.</p>
          </div>
          <span className="usage-live"><i /> Synced with your workspace</span>
        </div>
        <div className="usage-grid">
          {usageItems.map(({ key, label, detail, icon: Icon, tint, page }) => (
            <article className="usage-card" key={key}>
              <div className="usage-card-top">
                <span className={`metric-icon ${tint}`}><Icon size={18} /></span>
                <span className="usage-current">CURRENT TOTAL</span>
              </div>
              <strong>{number(values[key])}</strong>
              <h3>{label}</h3>
              <p>{detail}</p>
              <button className="usage-card-link" onClick={() => onPage(page)}>
                View {key === "websites" ? "websites" : key === "leads" ? "contacts" : key === "impressions" ? "analytics" : "campaigns"} <ArrowRight size={14} />
              </button>
            </article>
          ))}
        </div>
      </section>

      <aside className="usage-note">
        <span className="usage-note-icon"><CreditCard size={18} /></span>
        <div>
          <h2>Plan limits aren’t configured yet</h2>
          <p>We show your actual usage, but plan-specific quotas and usage enforcement are not available yet. No quota bars or remaining allowances are shown until those limits are configured.</p>
        </div>
        <button className="button button-dark" onClick={() => onPage("billing")}>
          View billing <ArrowRight size={15} />
        </button>
      </aside>
    </div>
  );
}
