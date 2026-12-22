// Dibujo propio: un podio con una estrella.
export function BoxArt() {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true">
      <rect x="8" y="44" width="26" height="22" rx="3" fill="#7ec8e3" /><rect x="62" y="50" width="26" height="16" rx="3" fill="#f29b6b" /><rect x="35" y="34" width="26" height="32" rx="3" fill="#9ed67f" />
      <path d="M48 5l4 8.6 9.4 1.1-7 6.4 1.9 9.3L48 25.7l-8.3 4.7 1.9-9.3-7-6.4 9.4-1.1z" fill="#f5c451" />
      <g fill="#13303a" fontFamily="Lilita One,system-ui,sans-serif" fontSize="16" textAnchor="middle"><text x="21" y="61">2</text><text x="48" y="56">1</text><text x="75" y="64">3</text></g>
    </svg>
  );
}
