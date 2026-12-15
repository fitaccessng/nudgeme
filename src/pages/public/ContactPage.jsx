import { ArrowRight, Mail } from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import { pagePaths } from "../../routes.js";
import { PublicPageCTA, PublicPageHeading } from "./PublicComponents.jsx";

export default function ContactPage({ onAuth }) {
  return <PublicLayout active="contact" onSignup={() => onAuth("register")}>
    <main>
      <PublicPageHeading section="contact" title="We’re listening." description="Questions about Wake-up Call? Reach our team directly." />
      <section className="public-info-grid">
        <article><h2>Talk to a human</h2><p>Send product questions, accessibility feedback, or account inquiries to our support inbox.</p><a className="button button-dark" href="mailto:support@wakeupcall.app">Email support <Mail size={15} /></a></article>
        <article><h2>Need help installing?</h2><p>Our installation guide explains where to add the script and how to verify the website domain.</p><a className="button button-outline" href={pagePaths.docs}>Open documentation <ArrowRight size={14} /></a></article>
      </section>
      <PublicPageCTA onSignup={() => onAuth("register")} />
    </main>
  </PublicLayout>;
}
