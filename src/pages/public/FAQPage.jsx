import { ChevronDown } from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import { PublicPageCTA, PublicPageHeading } from "./PublicComponents.jsx";

const questions = [
  ["Do I need to write code?", "No. Create campaigns in the visual editor. Installing the snippet is a one-time copy-and-paste step, or you can share it with a developer."],
  ["Which website platforms work?", "The SDK can be installed on WordPress, Shopify, Wix, Webflow, React, and custom HTML websites."],
  ["When are analytics recorded?", "The widget sends analytics only when the visitor has explicitly granted analytics consent. Lead submission requires separate visitor consent."],
  ["Can I connect an email provider?", "Direct provider integrations are not available yet. You can configure HTTPS webhook destinations; automatic delivery still requires an event worker."],
  ["Can I change or cancel my plan?", "Paid checkout uses Bachs when the platform owner has configured it. Subscription access is updated from verified Bachs webhooks; the billing portal is available for customers with an established Bachs billing profile."],
];

export default function FAQPage({ onAuth }) {
  return <PublicLayout active="faq" onSignup={() => onAuth("register")}>
    <main>
      <PublicPageHeading section="faq" title="Good questions." description="A few straightforward answers about setting up and using Wake-up Call." />
      <section className="public-faq">
        {questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{answer}</p></details>)}
      </section>
      <PublicPageCTA onSignup={() => onAuth("register")} />
    </main>
  </PublicLayout>;
}
