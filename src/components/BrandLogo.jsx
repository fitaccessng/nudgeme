export default function BrandLogo({ href = "/", className = "" }) {
  return (
    <a className={`brand-lockup ${className}`.trim()} href={href}>
      <img
        src="/getnudged-logo.png"
        alt="Getnudged"
        width="1080"
        height="272"
        decoding="async"
      />
    </a>
  );
}
