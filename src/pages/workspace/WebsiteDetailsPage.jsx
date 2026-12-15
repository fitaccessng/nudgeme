import { ArrowRight, Code2, Eye, Rocket, Target, Zap } from "lucide-react";
import { EmptyState, Metric, PanelHead, number } from "../../components/Shared.jsx";

export default function WebsiteDetailsPage({ website, campaigns, onInstall, onCampaigns }) {
  const siteCampaigns = campaigns.filter((campaign) => campaign.websiteId === website?.id);
  return <>
    <div className="page-heading"><div><div className="section-overline">WEBSITE DETAILS</div><h1>{website?.name || "Website not found"}</h1><p>{website?.domains?.join(", ") || "This website may have been removed or belongs to another account."}</p></div><button className="button button-dark" onClick={onInstall} disabled={!website}><Code2 size={15} /> Installation</button></div>
    {website && <>
      <div className="metric-grid"><Metric label="Popups" value={siteCampaigns.length} icon={Zap} change="Campaigns on this website" tint="mint" /><Metric label="Published" value={siteCampaigns.filter((campaign) => campaign.status === "published").length} icon={Rocket} change="Currently active" tint="blue" /><Metric label="Impressions" value={siteCampaigns.reduce((sum, campaign) => sum + Number(campaign.impressions || 0), 0)} icon={Eye} change="Recorded popup views" tint="peach" /><Metric label="Conversions" value={siteCampaigns.reduce((sum, campaign) => sum + Number(campaign.conversions || 0), 0)} icon={Target} change="Recorded actions" tint="lilac" /></div>
      <section className="panel website-detail-card"><PanelHead title="Campaigns on this website" subtitle="Campaign data from your connected site" action={<button className="link-button" onClick={onCampaigns}>View all popups <ArrowRight size={14} /></button>} />{siteCampaigns.length ? siteCampaigns.map((campaign) => <div className="website-campaign-row" key={campaign.id}><span className="campaign-symbol"><Zap size={14} /></span><span><b>{campaign.name}</b><small>{campaign.config?.type || "modal"} · {number(campaign.impressions)} impressions · {number(campaign.conversions)} conversions</small></span><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span></div>) : <EmptyState icon={Zap} title="No popups on this website yet" text="Create a campaign and publish it when the preview looks right." action="Go to popups" onClick={onCampaigns} />}</section>
    </>}
  </>;
}
