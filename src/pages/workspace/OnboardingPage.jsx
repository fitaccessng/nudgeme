import { ArrowRight, Check, Plus } from "lucide-react";

export default function OnboardingPage({ websites, campaigns, onPage, onCreate }) {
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
