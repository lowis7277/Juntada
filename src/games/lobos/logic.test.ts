import { beforeEach, describe, expect, it } from 'vitest';
import { __setClock, act, create, living, rolesFor, tick, view, type Role, type State } from './logic';

const no = { isHost: false };
const host = { isHost: true };
let T = 1_000_000;
beforeEach(() => { T = 1_000_000; __setClock(() => T); });

/** Partida con roles fijos: a lobo, b vidente, c curandera, d cazador, e y f aldeanos. */
function game(roles: Role[] = ['lobo', 'vidente', 'curandera', 'cazador', 'aldeano', 'aldeano']): State {
  const ids = roles.map((_, i) => 'abcdefghij'[i]);
  const st = create(ids);
  ids.forEach((p, i) => { st.role[p] = roles[i]; });
  for (const p of ids) act(st, p, { t: 'ready' }, no);
  return st;
}
/** Noche: cada uno elige; los que no aparecen eligen a alguien inofensivo. */
function night(st: State, picks: Record<string, string>) {
  for (const p of living(st)) {
    const t = picks[p] ?? view(st, p).nightOptions.find((x) => x !== picks.a) ?? view(st, p).nightOptions[0];
    act(st, p, { t: 'night', target: t }, no);
  }
}

describe('reparto', () => {
  it('lobos según la cantidad de jugadores', () => {
    expect(rolesFor(5).filter((r) => r === 'lobo')).toHaveLength(1);
    expect(rolesFor(7).filter((r) => r === 'lobo')).toHaveLength(2);
    expect(rolesFor(10).filter((r) => r === 'lobo')).toHaveLength(3);
    expect(rolesFor(6)).toContain('cazador');
    expect(rolesFor(8)).toHaveLength(8);
  });
});

describe('secretos', () => {
  it('cada uno ve solo su rol; los lobos se ven entre ellos', () => {
    const st = game(['lobo', 'lobo', 'vidente', 'curandera', 'aldeano', 'aldeano', 'aldeano']);
    expect(view(st, 'e').roles).toBeNull();
    expect(view(st, 'e').pack).toBeNull();
    expect(view(st, 'a').pack?.wolves).toEqual(['a', 'b']);
    expect(JSON.stringify(view(st, 'e'))).not.toContain('"lobo"');
  });
  it('a la noche todos eligen algo (así nadie se delata) y la partida no avanza hasta que eligen todos', () => {
    const st = game();
    expect(st.phase).toBe('night');
    for (const p of living(st)) expect(view(st, p).nightOptions.length).toBeGreaterThan(0);
    act(st, 'a', { t: 'night', target: 'e' }, no);
    expect(st.phase).toBe('night');
  });
});

describe('la noche', () => {
  it('los lobos matan a su víctima y se revela su rol', () => {
    const st = game();
    night(st, { a: 'e', c: 'f' });
    expect(st.alive.e).toBe(false);
    expect(st.morning?.died).toEqual(['e']);
    expect(st.phase).toBe('morning');
  });
  it('la curandera salva a la víctima', () => {
    const st = game();
    night(st, { a: 'e', c: 'e' });
    expect(st.alive.e).toBe(true);
    expect(st.morning?.saved).toBe(true);
  });
  it('la curandera no puede proteger a la misma persona dos noches seguidas', () => {
    const st = game();
    night(st, { a: 'e', c: 'f' });
    T += 20_000; tick(st, T); // mañana → día
    T += 200_000; tick(st, T); // día → votación
    for (const p of living(st)) act(st, p, { t: 'vote', target: 'nadie' }, no);
    expect(view(st, 'c').nightOptions).not.toContain('f');
  });
  it('la vidente se entera si alguien es lobo, solo ella', () => {
    const st = game();
    night(st, { a: 'e', b: 'a', c: 'f' });
    expect(view(st, 'b').seer).toEqual([{ day: 1, who: 'a', wolf: true }]);
    expect(view(st, 'f').seer).toEqual([]);
  });
});

describe('el día', () => {
  it('se vota y el más votado se va; empate: nadie', () => {
    const st = game();
    night(st, { a: 'e', c: 'f' });
    act(st, 'f', { t: 'ready' }, no); // mañana
    T += 20_000; tick(st, T);
    T += 200_000; tick(st, T);
    expect(st.phase).toBe('vote');
    act(st, 'a', { t: 'vote', target: 'b' }, no);
    act(st, 'b', { t: 'vote', target: 'a' }, no);
    act(st, 'c', { t: 'vote', target: 'a' }, no);
    act(st, 'd', { t: 'vote', target: 'a' }, no);
    act(st, 'f', { t: 'vote', target: 'b' }, no);
    expect(st.alive.a).toBe(false);
    expect(st.winner).toBe('pueblo');
  });
  it('si muere el cazador, dispara', () => {
    const st = game();
    night(st, { a: 'd', c: 'f' });
    expect(st.phase).toBe('hunter');
    expect(act(st, 'b', { t: 'shoot', target: 'a' }, no)).toBe(false);
    act(st, 'd', { t: 'shoot', target: 'a' }, no);
    expect(st.alive.a).toBe(false);
    expect(st.winner).toBe('pueblo');
  });
  it('los lobos ganan cuando son tantos como el resto', () => {
    const st = game(['lobo', 'aldeano', 'aldeano']);
    night(st, { a: 'b' });
    expect(st.winner).toBe('lobos');
    expect(view(st, 'c').roles).not.toBeNull(); // al final se ven todos los roles
  });
  it('el anfitrión puede adelantar', () => {
    const st = game();
    expect(act(st, 'a', { t: 'skip' }, host)).toBe(true);
    expect(st.phase).not.toBe('night');
  });
});

describe('robustez', () => {
  it('partidas al azar de 5 a 10 terminan', () => {
    for (let n = 5; n <= 10; n++) {
      const st = create(Array.from({ length: n }, (_, i) => 'p' + i));
      for (const p of st.players) act(st, p, { t: 'ready' }, no);
      let guard = 0;
      while (st.phase !== 'done' && guard++ < 500) { T += 400_000; tick(st, T); }
      expect(st.phase).toBe('done');
      expect(st.winner).not.toBeNull();
    }
  });
});
