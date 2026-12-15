import { ArrowRight, ShieldCheck } from "lucide-react";
import { adminNavigation } from "../routes.js";

export default function AdminLayout({ page, onPage, children }) {
  return <section className="admin-layout">
    <header className="admin-layout-header"><div><span className="section-overline">PLATFORM OPERATIONS</span><h1><ShieldCheck size={19} /> Administration</h1><p>Platform-wide tools are kept separate from customer workspace settings.</p></div><span className="data-stamp">Restricted</span></header>
    <nav className="admin-route-links" aria-label="Administration pages">{adminNavigation.map(([id, label]) => <button key={id} className={page === id ? "active" : ""} onClick={() => onPage(id)}>{label}<ArrowRight size={13} /></button>)}</nav>
    {children}
  </section>;
}
