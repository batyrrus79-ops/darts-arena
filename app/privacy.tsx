import policy from '../PRIVACY.md';

export function Privacy() {
  return <details className="privacy">
    <summary>Политика конфиденциальности</summary>
    {policy.trim().split(/\n\n+/).slice(1).map((part,i) =>
      part.startsWith('## ') ? <h3 key={i}>{part.slice(3)}</h3> : <p key={i}>{part}</p>
    )}
  </details>;
}
