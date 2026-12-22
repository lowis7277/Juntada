// Dibujo propio: un reloj de arena con las tres rondas al lado (hablar, una palabra, mímica).
export function BoxArt() {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true">
      <g stroke="#13303a" strokeWidth="3" strokeLinejoin="round">
        <path d="M14 10h32v8c0 9-10 12-10 18s10 9 10 18v8H14v-8c0-9 10-12 10-18s-10-9-10-18z" fill="#f6f1e4" />
        <path d="M18 60c0-7 6-10 12-13 6 3 12 6 12 13z" fill="#f5c451" strokeWidth="0" /><path d="M20 21h20c-2 5-7 7-10 11-3-4-8-6-10-11z" fill="#f5c451" strokeWidth="0" />
        <path d="M10 8h40M10 64h40" strokeWidth="6" strokeLinecap="round" />
        <path d="M58 8h28v14H70l-6 6v-6h-6z" fill="#7fd1a8" /><path d="M58 32h14v10h-6l-4 5v-5h-4z" fill="#ff9d5c" />
      </g>
      <path d="M66 64l5-9M76 64l-5-9V50M62 50l9 2 9-6" fill="none" stroke="#b9a2f0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="71" cy="43" r="4.500" fill="#b9a2f0" />
    </svg>
  );
}
