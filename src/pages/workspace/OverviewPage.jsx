import { Activity, ArrowRight, ArrowUpRight, Check, ChevronRight, Eye, Globe2, MousePointer2, Plus, Target, Users, Zap } from "lucide-react";
import { ActivityRow, CampaignRow, ChartEmpty, EmptyState, Metric, PanelHead } from "../../components/Shared.jsx";

export default function OverviewPage({ dashboard, campaigns, websites, counts, onPage, onCreate }) {
  const recent = dashboard.activity || [];
  return <>
    <div className="page-heading"><div><div className="section-overline">YOUR WORKSPACE, AT A GLANCE</div><h1>Good morning.</h1><p>Here’s what your website has been up to.</p></div><button className="button button-dark" onClick={onCreate}><Plus size={16} /> Create a popup</button></div>
    <div className="metric-grid">
      <Metric label="Impressions" value={counts.impressions} icon={Eye} change="All time" tint="mint" />
      <Metric label="Clicks" value={counts.clicks} icon={MousePointer2} change="All time" tint="blue" />
      <Metric label="Conversions" value={counts.conversions} icon={Target} change="All time" tint="peach" />
      <Metric label="New contacts" value={counts.leads} icon={Users} change="With consent" tint="lilac" />
    </div>
    <div className="overview-grid">
      <section className="panel performance-panel"><PanelHead title="Your performance" subtitle="Engagement across all connected websites" action={<button className="link-button" onClick={() => onPage("analytics")}>View analytics <ArrowRight size={14} /></button>} /><ChartEmpty message="Time-series reporting will appear here as event data grows." /><div className="chart-legend"><span><i className="legend-impression" /> Impressions</span><span><i className="legend-click" /> Clicks</span><span className="chart-period">All time</span></div></section>
      <section className="panel campaign-panel"><PanelHead title="Your popups" subtitle={`${campaigns.length} ${campaigns.length === 1 ? "campaign" : "campaigns"} so far`} action={<button className="icon-button" onClick={() => onPage("campaigns")} aria-label="View all campaigns"><ArrowUpRight size={16} /></button>} />{campaigns.length ? <div className="compact-campaigns">{campaigns.slice(0, 4).map((campaign) => <CampaignRow key={campaign.id} campaign={campaign} />)}</div> : <EmptyState icon={Zap} title="Nothing popping yet" text="Create a popup and give your visitors a reason to stick around." action="Create a popup" onClick={onCreate} />}</section>
      <section className="panel activity-panel"><PanelHead title="Recent activity" subtitle="The latest from your visitors" />{recent.length ? <div className="activity-list">{recent.slice(0, 5).map((event) => <ActivityRow key={`${event.source}-${event.id}`} event={event} />)}</div> : <div className="small-empty"><div className="empty-icon"><Activity size={18} /></div><strong>Your activity will show up here</strong><p>Once visitors interact with a published popup, you’ll see it here.</p></div>}</section>
      <section className="panel getting-started"><span className="section-overline">A QUICK START</span><h3>Three little steps to launch.</h3><div className="steps"><div className="step-row done"><span><Check size={14} /></span><div><b>Create your account</b><small>You’re here. That’s step one.</small></div></div><button className="step-row" onClick={() => onPage("websites")}><span>2</span><div><b>Connect a website</b><small>We’ll give you one small script.</small></div><ChevronRight size={16} /></button><button className="step-row" onClick={onCreate}><span>3</span><div><b>Make your first popup</b><small>Pick a template and make it yours.</small></div><ChevronRight size={16} /></button></div><button className="text-button learn-button" onClick={() => onPage("websites")}>See the setup guide <ArrowRight size={14} /></button></section>
    </div>
    <div className="website-callout"><span className="callout-icon"><Globe2 size={19} /></span><div><b>{websites.length ? `${websites.length} website${websites.length === 1 ? "" : "s"} connected` : "Ready to connect your website?"}</b><p>{websites.length ? "Manage the domains where your campaigns appear." : "A tiny script is all it takes to bring your first popup to life."}</p></div><button className="button button-outline" onClick={() => onPage("websites")}>{websites.length ? "Manage websites" : "Connect a website"} <ArrowRight size={14} /></button></div>
  </>;
}
