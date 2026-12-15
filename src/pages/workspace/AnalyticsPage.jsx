import { Activity, Eye, MousePointer2, Target, Users } from "lucide-react";
import { ChartEmpty, Metric, PanelHead, number } from "../../components/Shared.jsx";

export default function AnalyticsPage({ counts, campaigns }) {
  const clickRate = counts.impressions ? ((counts.clicks / counts.impressions) * 100).toFixed(1) : "0.0";
  const conversionRate = counts.clicks ? ((counts.conversions / counts.clicks) * 100).toFixed(1) : "0.0";
  return <>
    <div className="page-heading"><div><div className="section-overline">THE SIGNAL, NOT THE NOISE</div><h1>Analytics</h1><p>Every number comes from real interactions on your connected websites.</p></div><span className="data-stamp"><Activity size={14} /> All time</span></div>
    <div className="metric-grid"><Metric label="Impressions" value={counts.impressions} icon={Eye} change="Popup views" tint="mint" /><Metric label="Clicks" value={counts.clicks} icon={MousePointer2} change={`${clickRate}% click-through`} tint="blue" /><Metric label="Conversions" value={counts.conversions} icon={Target} change={`${conversionRate}% from clicks`} tint="peach" /><Metric label="Contacts" value={counts.leads} icon={Users} change="Visitor opt-ins" tint="lilac" /></div>
    <section className="panel analytics-chart-panel"><PanelHead title="Campaign performance" subtitle="A transparent view of your popup events" /><ChartEmpty message="A daily breakdown isn't available yet; totals above are live database counts." /></section>
    <section className="panel analytics-campaigns"><PanelHead title="By campaign" subtitle="Lifetime campaign totals" />{campaigns.length ? <div className="analytics-table"><div className="analytics-table-head"><span>CAMPAIGN</span><span>STATUS</span><span>IMPRESSIONS</span><span>CLICKS</span><span>CONVERSIONS</span></div>{campaigns.map((campaign) => <div className="analytics-table-row" key={campaign.id}><b>{campaign.name}</b><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span><span>{number(campaign.impressions)}</span><span>{number(campaign.clicks)}</span><span>{number(campaign.conversions)}</span></div>)}</div> : <div className="small-empty">Campaign data appears after your first popup is published.</div>}</section>
  </>;
}
