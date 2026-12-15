import { ChevronRight, Globe2, Plus } from "lucide-react";
import { EmptyState, PanelHead } from "../../components/Shared.jsx";

export default function WebsitesPage({ websites, activeWebsite, setActiveWebsite, onCreate }) {
  return <>
    <div className="page-heading"><div><div className="section-overline">YOUR CONNECTED SITES</div><h1>My websites</h1><p>Manage the domains where your campaigns appear.</p></div><button className="button button-dark" onClick={onCreate}><Plus size={16} /> Add website</button></div>
    {websites.length ? <section className="panel website-list-panel"><PanelHead title="Connected websites" subtitle={`${websites.length} website${websites.length === 1 ? "" : "s"}`} />{websites.map((website) => <button key={website.id} className={`website-select-row ${activeWebsite === website.id ? "selected" : ""}`} onClick={() => setActiveWebsite(website.id)}><span className="website-favicon"><Globe2 size={16} /></span><span><b>{website.name}</b><small>{website.domains?.join(", ")}</small></span><span className="website-list-action">Details <ChevronRight size={14} /></span></button>)}</section> : <section className="panel empty-websites"><EmptyState icon={Globe2} title="Your first website is one small step away" text="Connect a domain to get a unique installation snippet and begin publishing campaigns." action="Connect a website" onClick={onCreate} /></section>}
    <div className="platform-strip"><span>PLAYS NICELY WITH</span>{["WordPress", "Shopify", "Webflow", "Wix", "React", "Custom HTML"].map((item) => <span className="platform-chip" key={item}>{item}</span>)}</div>
  </>;
}
