import { describe, expect, it } from 'vitest';
import { CATS, PREGUNTAS } from './preguntas';

describe('preguntas de El Pescador', () => {
  it('hay al menos 200', () => {
    expect(PREGUNTAS.length).toBeGreaterThanOrEqual(200);
  });
  it('todas tienen categoría válida, pregunta y respuesta', () => {
    for (const [c, q, a] of PREGUNTAS) {
      expect(Object.keys(CATS), q).toContain(c);
      expect(q.trim().length, q).toBeGreaterThan(10);
      expect(q.trim().endsWith('?'), `"${q}" tiene que terminar con ?`).toBe(true);
      expect(a.trim().length, q).toBeGreaterThan(0);
    }
  });
  it('las respuestas son cortas (para poder mentir en voz alta)', () => {
    for (const [, q, a] of PREGUNTAS) expect(a.length, `respuesta larga en "${q}"`).toBeLessThanOrEqual(60);
  });
  it('no hay preguntas repetidas', () => {
    const seen = new Set<string>();
    for (const [, q] of PREGUNTAS) {
      const k = q.toLowerCase().replace(/[^a-záéíóúñü0-9]/g, '');
      expect(seen.has(k), `repetida: "${q}"`).toBe(false);
      seen.add(k);
    }
  });
});
