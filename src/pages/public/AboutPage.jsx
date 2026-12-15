import { ArrowRight } from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import { pagePaths } from "../../routes.js";
import { PublicPageCTA, PublicPageHeading } from "./PublicComponents.jsx";

export default function AboutPage({ onAuth }) {
  return <PublicLayout active="about" onSignup={() => onAuth("register")}>
    <main>
      <PublicPageHeading section="about" title="Less noise. More connection." description="Wake-up Call helps websites make the right invitation at the right moment." />
      <section className="public-story">
        <p>Most website popups ask for attention before earning it. Wake-up Call is built around a simpler idea: make an invitation useful, well-timed, and respectful of the visitor.</p>
        <p>Our product gives small teams a visual way to create campaigns, target them thoughtfully, and understand their results without adding a heavyweight toolchain.</p>
        <a className="button button-dark" href={pagePaths.signup}>Build your first popup <ArrowRight size={14} /></a>
      </section>
      <PublicPageCTA onSignup={() => onAuth("register")} />
    </main>
  </PublicLayout>;
}
