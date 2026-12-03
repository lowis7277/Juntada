import { describe, expect, it, vi } from 'vitest';
import { avisos } from './Avisos';

describe('cola de avisos', () => {
  it('muestra de a uno, cada toque pasa al siguiente y nada se cierra solo', () => {
    vi.useFakeTimers();
    avisos.clear();
    avisos.push('a'); avisos.push('b'); avisos.push('c');
    vi.advanceTimersByTime(60_000);
    expect(avisos.list()).toHaveLength(3);
    const seen: unknown[] = [];
    while (avisos.list().length) { seen.push(avisos.list()[0].node); avisos.next(); }
    expect(seen).toEqual(['a', 'b', 'c']);
    vi.useRealTimers();
  });

  it('los poco importantes (auto) se pueden cerrar solos sin tocar los demás', () => {
    avisos.clear();
    avisos.push('a', '', { auto: 2000 }); avisos.push('b');
    avisos.close(avisos.list()[0].id);
    expect(avisos.list().map((x) => x.node)).toEqual(['b']);
    avisos.clear();
  });

  it('clear vacía la cola', () => {
    avisos.push('x'); avisos.push('y');
    avisos.clear();
    expect(avisos.list()).toHaveLength(0);
  });
});
