import { ArrowRight } from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import { pagePaths } from "../../routes.js";
import { PublicPageCTA, PublicPageHeading } from "./PublicComponents.jsx";

const platforms = ["WordPress", "Shopify", "Wix", "Webflow", "React", "Custom HTML"];

export default function IntegrationsPage({ onAuth }) {
  return <PublicLayout active="integrations" onSignup={() => onAuth("register")}>
    <main>
      <PublicPageHeading section="integrations" title="Good things, connected." description="Install on your website and route consented events to your own tools." />
      <section className="public-info-grid">
        <article><h2>Website platforms</h2><p>Use the installation snippet with WordPress, Shopify, Wix, Webflow, React, or a custom HTML site. Add the script to your site and verify its registered domain.</p><div className="platform-strip">{platforms.map((platform) => <span className="platform-chip" key={platform}>{platform}</span>)}</div></article>
        <article><h2>Automation and email tools</h2><p>HTTPS webhook destinations are supported for consented lead and conversion events. Direct Mailchimp, Brevo, and HubSpot connections are not yet available.</p><a className="button button-dark" href={pagePaths.docs}>Read installation docs <ArrowRight size={14} /></a></article>
      </section>
      <PublicPageCTA onSignup={() => onAuth("register")} />
    </main>
  </PublicLayout>;
}
