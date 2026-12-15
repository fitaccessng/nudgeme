import PublicLayout from "../../layouts/PublicLayout.jsx";
import { PublicPageCTA, PublicPageHeading } from "./PublicComponents.jsx";

const steps = [
  ["01", "Connect a website", "Create an account, add your site and its domain, then copy its unique installation snippet from the dashboard."],
  ["02", "Install the SDK", "Paste the snippet before the closing body tag or use your platform’s custom code area. Publish the site and confirm the registered domain."],
  ["03", "Create and publish", "Build a campaign, choose a trigger and audience rules, preview it, then publish it to the connected website."],
  ["04", "Respect consent", "SDK analytics events are recorded only after analytics consent. Lead forms record contact details only when a visitor submits consent."],
];

export default function DocumentationPage({ onAuth }) {
  return <PublicLayout active="docs" onSignup={() => onAuth("register")}>
    <main>
      <PublicPageHeading section="documentation" title="A clear path to launch." description="Install the SDK, publish a campaign, and record consented interactions." />
      <section className="public-docs">
        {steps.map(([number, title, description]) => <article key={number}><span>{number}</span><div><h2>{title}</h2><p>{description}</p></div></article>)}
      </section>
      <PublicPageCTA onSignup={() => onAuth("register")} />
    </main>
  </PublicLayout>;
}
