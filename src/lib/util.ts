// Utilidades sin dependencias de React: almacenamiento, azar, nombres y posiciones.

const hasWindow = typeof window !== 'undefined';
export const params = new URLSearchParams(hasWindow ? window.location.search : '');

// ?p=2 separa el almacenamiento: sirve para probar varios jugadores en el mismo navegador.
const prof = (params.get('p') || '').replace(/[^\w-]/g, '').slice(0, 8);
const NS = 'juntada' + (prof ? '.' + prof : '') + '.';

export const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(NS + k);
      return v === null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): void {
    try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
  },
  del(k: string): void {
    try { localStorage.removeItem(NS + k); } catch { /* nada */ }
  },
};

export function shuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

function rnd(n: number): number[] {
  try { return Array.from(crypto.getRandomValues(new Uint32Array(n))); } catch { return Array.from({ length: n }, () => Math.floor(Math.random() * 2 ** 32)); }
}

export function rid(n: number): string {
  const c = 'abcdefghijkmnpqrstuvwxyz23456789';
  return rnd(n).map((x) => c[x % c.length]).join('');
}

export function newCode(): string {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return rnd(4).map((x) => A[x % A.length]).join('');
}

export const cleanName = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 16);

export function hash(s: string): string {
  let h = 5381;
  for (const ch of s) h = ((h << 5) + h + (ch.codePointAt(0) ?? 0)) | 0;
  return (h >>> 0).toString(36);
}

export const plural = (n: number, uno: string, varios?: string): string => (n === 1 ? uno : varios ?? uno + 's');

/** Posiciones con empates: [10, 8, 8, 5] → [1, 2, 2, 4]. La lista tiene que venir ordenada de mayor a menor. */
export function ranks<T extends { score: number }>(list: readonly T[]): number[] {
  let rank = 0;
  return list.map((r, i) => {
    if (i === 0 || r.score !== list[i - 1].score) rank = i + 1;
    return rank;
  });
}
