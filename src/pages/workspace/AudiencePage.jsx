import { useState } from "react";
import { CheckCircle2, LockKeyhole, Users } from "lucide-react";
import { EmptyState, relativeTime } from "../../components/Shared.jsx";

export default function AudiencePage({ leads }) {
  const [query, setQuery] = useState("");
  const filtered = leads.filter((lead) => `${lead.name || ""} ${lead.email || ""} ${lead.websiteName || ""}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="page-heading"><div><div className="section-overline">PEOPLE, NOT PROFILES</div><h1>Your audience</h1><p>Contacts captured with clear visitor consent.</p></div><span className="audience-total"><Users size={15} /> {leads.length} contacts</span></div>
    <div className="toolbar"><div className="search-field"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search contacts…" aria-label="Search contacts" /><span><Users size={14} /></span></div><span className="toolbar-count">Consent recorded for every contact</span></div>
    <section className="panel table-panel"><div className="lead-table-head"><span>CONTACT</span><span>WEBSITE</span><span>CAMPAIGN</span><span>CONSENT</span><span>ADDED</span></div>{filtered.length ? filtered.map((lead) => <div className="lead-table-row" key={lead.id}><span className="lead-contact"><span>{(lead.name || lead.email || "?").slice(0, 1).toUpperCase()}</span><span><b>{lead.name || "—"}</b><small>{lead.email || "No email address"}</small></span></span><span>{lead.websiteName || "—"}</span><span>{lead.campaignName || "—"}</span><span className="consent-badge"><CheckCircle2 size={14} /> Opted in</span><span className="table-cell-muted">{relativeTime(lead.createdAt)}</span></div>) : <EmptyState icon={Users} title={leads.length ? "No matching contacts" : "Your audience starts here"} text={leads.length ? "Try another name or email." : "When a visitor opts in through one of your campaigns, they’ll appear here."} />}</section>
    <p className="privacy-note"><LockKeyhole size={15} /> Contacts are collected only after the visitor actively consents.</p>
  </>;
}
