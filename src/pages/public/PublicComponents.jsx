import { ArrowRight, Check, LockKeyhole } from "lucide-react";

export function PublicPageHeading({ section, title, description }) {
  return <section className="public-page-heading">
    <span className="section-overline">WAKE-UP CALL / {section.toUpperCase()}</span>
    <h1>{title}</h1>
    <p>{description}</p>
  </section>;
}

export function PublicPageCTA({ onSignup }) {
  return <section className="public-page-cta">
    <div><span className="section-overline">MAKE EVERY VISIT COUNT</span><h2>A better popup starts with a good moment.</h2></div>
    <button className="button button-lime" onClick={onSignup}>Get started <ArrowRight size={15} /></button>
  </section>;
}

export function PriceCard({ name, price, description, features, onClick, cta, featured, busy, checkoutReady }) {
  const isDescriptor = price.length > 5;
  const isPaid = ["Starter", "Pro", "Lifetime"].includes(name);
  const unavailable = isPaid && checkoutReady !== true;
  return <article className={`price-card ${featured ? "price-featured" : ""}`}>
    <div className="price-head"><span>{name}</span>{featured && <small>MOST POPULAR</small>}</div>
    <div className={`price-amount ${isDescriptor ? "price-label" : ""}`}>{price}<small>{name === "Starter" || name === "Pro" || name === "Lifetime" ? "via Bachs" : ""}</small></div>
    <p>{description}</p>
    <ul>{features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul>
    <button className={`button ${featured ? "button-lime" : "button-outline"}`} onClick={onClick} disabled={busy || unavailable}>
      {unavailable ? "Bachs not configured" : cta}{unavailable ? <LockKeyhole size={14} /> : <ArrowRight size={15} />}
    </button>
  </article>;
}
