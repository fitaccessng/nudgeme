import { Activity, ArrowRight, BarChart3, ChevronRight, Mail, MousePointer2, Zap } from "lucide-react";

export function number(value) {
  return Number(value || 0).toLocaleString();
}

export function relativeTime(value) {
  if (!value) return "—";
  const elapsed = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

export function Field({ label, children, hint }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Metric({ label, value, icon: Icon, change, tint }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tint}`}><Icon size={17} /></span></div><div className="metric-value">{number(value)}</div><div className="metric-change"><span>{change}</span></div></div>;
}

export function PanelHead({ title, subtitle, action }) {
  return <div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

export function ChartEmpty({ message }) {
  return <div className="chart-placeholder"><div className="chart-grid-lines"><i /><i /><i /><i /></div><div className="chart-empty-content"><span><BarChart3 size={20} /></span><b>No chart data yet</b><small>{message}</small></div><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div>;
}

export function CampaignRow({ campaign }) {
  return <div className="compact-campaign-row"><span className={`campaign-symbol ${campaign.status}`}><Zap size={14} /></span><div className="campaign-row-copy"><strong>{campaign.name}</strong><small>{campaign.config?.type || campaign.format || "modal"} · {campaign.status}</small></div><span className={`status-pill status-${campaign.status}`}>{campaign.status}</span></div>;
}

export function ActivityRow({ event }) {
  const label = event.source === "lead" ? "New contact captured" : ({ impression: "Popup viewed", click: "Popup clicked", conversion: "A conversion" }[event.type] || "Visitor activity");
  return <div className="activity-row"><span className={`activity-icon ${event.source === "lead" ? "activity-lead" : ""}`}>{event.source === "lead" ? <Mail size={14} /> : <MousePointer2 size={14} />}</span><div><b>{label}</b><small>{event.campaignName || "Campaign"} · {relativeTime(event.createdAt)}</small></div><ChevronRight size={14} /></div>;
}

export function EmptyState({ icon: Icon, title, text, action, onClick }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={20} /></div><strong>{title}</strong><p>{text}</p>{action && <button className="button button-outline button-small" onClick={onClick}>{action} <ArrowRight size={14} /></button>}</div>;
}
