import { ArrowRight } from "lucide-react";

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
      <a className="brand-lockup brand-dark" href="/"><span className="brand-mark">w.</span><span>wake-up call</span></a>
      <nav className="landing-links" aria-label="Public pages">{links.map(([href, label]) => <a key={href} href={href} aria-current={active === href.slice(1) ? "page" : undefined}>{label}</a>)}</nav>
      <div className="landing-actions"><a className="text-button" href="/login">Log in</a><button className="button button-dark button-small" onClick={onSignup}>Get started <ArrowRight size={15} /></button></div>
    </header>
    {children}
    <footer className="landing-footer">
      <a className="brand-lockup brand-dark" href="/"><span className="brand-mark">w.</span><span>wake-up call</span></a>
      <nav className="public-footer-links" aria-label="Company pages"><a href="/about">About</a><a href="/docs">Documentation</a><a href="/faq">FAQ</a><a href="/contact">Contact</a></nav>
      <span>© 2026 Wake-up Call</span>
    </footer>
  </div>;
}
