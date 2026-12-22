// Dibujo propio: pistas en papelitos, con las repetidas tachadas.
export function BoxArt() {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true">
      <g transform="rotate(-9 26 42)"><rect x="8" y="26" width="34" height="30" rx="5" fill="#8fa3a8" /><path d="M14 34l22 14M36 34L14 48" stroke="#13303a" strokeWidth="4" strokeLinecap="round" /></g>
      <g transform="rotate(9 70 42)"><rect x="54" y="26" width="34" height="30" rx="5" fill="#8fa3a8" /><path d="M60 34l22 14M82 34L60 48" stroke="#13303a" strokeWidth="4" strokeLinecap="round" /></g>
      <rect x="28" y="8" width="40" height="46" rx="6" fill="#f5c451" stroke="#13303a" strokeWidth="3" />
      <path d="M42 24l8-6v28" fill="none" stroke="#13303a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
