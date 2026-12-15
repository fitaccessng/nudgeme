import { useState } from "react";
import { ArrowRight, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { Field } from "../../components/Shared.jsx";

export default function AIAssistantPage({ busy, aiStatus, onGenerate, onOpenEditor }) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const generated = await onGenerate(prompt);
      if (generated) setResult(generated);
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  return <>
    <div className="page-heading"><div><div className="section-overline">A CREATIVE STARTING POINT</div><h1>AI popup assistant</h1><p>Give it a plain-language instruction. It will draft popup content, format, trigger and form settings for the editor.</p></div></div>
    <section className="panel ai-assistant-card"><div className="inline-note"><Sparkles size={15} /> Small model: <strong>{aiStatus?.modelLabel || "Checking AI model…"}</strong>. Gemini offers free and usage-based API pricing; <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">check current prices</a>.</div><form className="settings-form" onSubmit={submit}><Field label="What should your popup say or do?"><textarea rows="4" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Example: Welcome new visitors to my flower shop, invite them to join our email list, and show it after they scroll halfway down." required maxLength={2000} /></Field><button className="button button-dark" disabled={busy || !prompt.trim() || !aiStatus?.enabled}>{busy ? <LoaderCircle className="spin" size={15} /> : <Sparkles size={15} />} Create my popup</button></form>{!aiStatus?.enabled && <p className="admin-alert">AI is not configured. Ask the platform owner to add a Gemini API key to the server environment.</p>}{error && <p className="admin-alert">{error}</p>}{result && <div className="ai-result"><span className="section-overline">GENERATED POPUP · REVIEW BEFORE PUBLISHING</span><h2>{result.headline}</h2><p>{result.body}</p><b>{result.buttonText || "No button"}</b><p>{result.format} · {result.trigger} trigger · {result.formEnabled ? "Lead form enabled" : "No lead form"}</p><div><button className="button button-outline" onClick={onOpenEditor}>Continue in popup editor <ArrowRight size={14} /></button></div></div>}<p className="inline-note"><ShieldCheck size={15} /> Keep passwords, payment details and private customer information out of your prompt. Your instructions and popup draft are sent to the configured AI provider.</p></section>
  </>;
}
