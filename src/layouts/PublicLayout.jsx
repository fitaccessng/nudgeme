import { ArrowRight } from "lucide-react";
import BrandLogo from "../components/BrandLogo.jsx";

const links = [
  ["/features", "Features"],
  ["/templates", "Templates"],
  ["/pricing", "Pricing"],
  ["/integrations", "Integrations"],
  ["/docs", "Docs"],
];

export default function PublicLayout({ children, active, onSignup }) {
  return <div className="landing public-page">
    <header className="landing-nav public-page-nav">
      <BrandLogo className="brand-dark" />
      <nav className="landing-links" aria-label="Public pages">{links.map(([href, label]) => <a key={href} href={href} aria-current={active === href.slice(1) ? "page" : undefined}>{label}</a>)}</nav>
      <div className="landing-actions"><a className="text-button" href="/login">Log in</a><button className="button button-dark button-small" onClick={onSignup}>Get started <ArrowRight size={15} /></button></div>
    </header>
    {children}
    <footer className="landing-footer">
      <BrandLogo className="brand-dark" />
      <nav className="public-footer-links" aria-label="Company pages"><a href="/about">About</a><a href="/docs">Documentation</a><a href="/faq">FAQ</a><a href="/contact">Contact</a></nav>
      <span>© 2026 Getnudged</span>
    </footer>
  </div>;
}
