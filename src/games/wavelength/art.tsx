// Dibujo propio: el dial con el blanco destapado y la aguja.
export function BoxArt() {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true">
      <path d="M8 58a40 40 0 0 1 80 0z" fill="#f6f1e4" stroke="#13303a" strokeWidth="3" />
      <path d="M48 58L59 20.500A39 39 0 0 1 80 36z" fill="#f5c451" /><path d="M48 58L64.500 22.700A39 39 0 0 1 76 31z" fill="#e8624a" />
      <path d="M48 58L62 25" stroke="#13303a" strokeWidth="5" strokeLinecap="round" /><circle cx="48" cy="58" r="8" fill="#13303a" />
    </svg>
  );
}
