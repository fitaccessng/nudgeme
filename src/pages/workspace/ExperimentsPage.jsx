import { Activity, Plus } from "lucide-react";
import { EmptyState, number } from "../../components/Shared.jsx";

export default function ExperimentsPage({ experiments, campaigns, onCreate }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">A LITTLE CURIOSITY GOES FAR</div><h1>A/B tests</h1><p>Try a different headline or offer, then compare actual visitor responses.</p></div><button className="button button-dark" disabled={!campaigns.some((campaign) => campaign.status !== "draft")} onClick={onCreate}><Plus size={16} /> New variant</button></div>
    <div className="experiment-summary"><span className="metric-icon blue"><Activity size={18} /></span><div><b>{experiments.length} variants across your campaigns</b><small>Eligible page views are randomly assigned by traffic weight. Consented impressions, clicks, and conversions are measured.</small></div></div>
    <section className="panel table-panel"><div className="experiment-table-head"><span>VARIANT</span><span>CAMPAIGN</span><span>WEIGHT</span><span>IMPRESSIONS</span><span>CLICKS</span><span>CONVERSIONS</span></div>{experiments.length ? experiments.map((variant) => <div className="experiment-table-row" key={variant.id}><span><b>{variant.name}</b><small>{variant.content?.title}</small></span><span>{variant.campaignName}</span><span>{variant.weight}%</span><span>{number(variant.impressions)}</span><span>{number(variant.clicks)}</span><span>{number(variant.conversions)}</span></div>) : <EmptyState icon={Activity} title="Test a new idea" text="Create a second version of a live campaign and let real visitor behavior tell you what resonates." action={campaigns.length ? "Create a variant" : null} onClick={onCreate} />}</section>
  </>;
}
