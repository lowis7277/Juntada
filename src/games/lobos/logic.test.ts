import { beforeEach, describe, expect, it } from 'vitest';
import { __setClock, act, create, deal, living, SPY, tick, view, type State } from './logic';
import { balanceOf, invalidSet, PRESETS, randomSet, type Role } from './roles';

const no = { isHost: false };
const host = { isHost: true };
let T = 1_000_000;
beforeEach(() => { T = 1_000_000; __setClock(() => T); });

const IDS = 'abcdefghij'.split('');
/** Partida con roles fijos, ya en la primera noche. */
function game(roles: Role[]): State {
  const st = create(IDS.slice(0, roles.length));
  deal(st, roles);
  for (const p of st.players) act(st, p, { t: 'ready' }, no);
  return st;
}
/** Noche: cada uno elige; los que no aparecen eligen algo inofensivo (no la víctima). */
function night(st: State, picks: Record<string, string>) {
  const victims = Object.values(picks);
  for (const p of living(st)) {
    if (st.phase !== 'night') return;
    const v = view(st, p);
    if (v.me.nightTask === 'cupid') continue;
    const t = picks[p] ?? v.nightOptions.find((x) => !victims.includes(x) && x !== p) ?? v.nightOptions[0];
    act(st, p, { t: 'night', target: t }, no);
  }
}
const toVote = (st: State) => { for (const p of living(st)) act(st, p, { t: 'ready' }, no); T += 400_000; tick(st, T); };
const notes = (st: State, p: string) => view(st, p).me.notes.map((n) => n.text).join(' | ');

describe('balance', () => {
  it('las mezclas sugeridas son válidas y equilibradas', () => {
    for (let n = 5; n <= 10; n++) {
      expect(invalidSet(PRESETS[n], n)).toBeNull();
      expect(Math.abs(balanceOf(PRESETS[n]))).toBeLessThan(3);
    }
  });
  it('la mezcla al azar es válida, equilibrada y variada', () => {
    for (let n = 5; n <= 10; n++) {
      const seen = new Set<string>();
      for (let k = 0; k < 40; k++) {
        const roles = randomSet(n);
        expect(invalidSet(roles, n)).toBeNull();
        expect(Math.abs(balanceOf(roles))).toBeLessThanOrEqual(2);
        seen.add([...roles].sort().join());
      }
      expect(seen.size).toBeGreaterThan(5);
    }
  });
  it('mezclas inválidas', () => {
    expect(invalidSet(['vidente', 'aldeano', 'aldeano', 'aldeano', 'aldeano'], 5)).toMatch(/lobo/);
    expect(invalidSet(['lobo', 'hermano', 'aldeano', 'aldeano', 'aldeano'], 5)).toMatch(/hermanos/);
    expect(invalidSet(['lobo', 'lobo', 'lobo', 'aldeano', 'aldeano'], 5)).toMatch(/tantos/);
  });
  it('el anfitrión elige los roles y reparte', () => {
    const st = create(IDS.slice(0, 6));
    expect(st.phase).toBe('setup');
    expect(act(st, 'a', { t: 'roles', roles: ['lobo', 'vidente'] }, host)).toBe(true);
    expect(act(st, 'a', { t: 'deal' }, host)).toBe(false); // faltan roles
    act(st, 'a', { t: 'roles', roles: ['lobo', 'vidente', 'bruja', 'aldeano', 'aldeano', 'traidor'] }, host);
    expect(act(st, 'b', { t: 'deal' }, no)).toBe(false);
    expect(act(st, 'a', { t: 'deal' }, host)).toBe(true);
    expect(Object.values(st.role).sort()).toEqual(['aldeano', 'aldeano', 'bruja', 'lobo', 'traidor', 'vidente']);
  });
});

describe('secretos', () => {
  it('cada uno ve solo su rol; la manada se ve entre ella; el traidor no la ve', () => {
    const st = game(['lobo', 'lobo', 'traidor', 'vidente', 'aldeano', 'aldeano', 'aldeano']);
    expect(view(st, 'e').roles).toBeNull();
    expect(view(st, 'e').pack).toBeNull();
    expect(view(st, 'c').pack).toBeNull();
    expect(view(st, 'a').pack?.wolves).toEqual(['a', 'b']);
  });
});

describe('roles del pueblo', () => {
  it('curandera salva; vidente ve lobos (y al licántropo como lobo, al traidor como no lobo)', () => {
    const st = game(['lobo', 'vidente', 'curandera', 'licantropo', 'traidor', 'aldeano', 'aldeano']);
    night(st, { a: 'f', b: 'd', c: 'f' });
    expect(st.alive.f).toBe(true);
    expect(notes(st, 'b')).toContain('{{d}} es lobo');
  });
  it('bruja: salva a la víctima y envenena a otro', () => {
    const st = game(['lobo', 'bruja', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    night(st, { a: 'c' });
    expect(st.phase).toBe('witch');
    expect(view(st, 'b').witch?.victim).toBe('c');
    expect(view(st, 'c').witch).toBeNull();
    act(st, 'b', { t: 'witch', save: true, kill: 'a' }, no);
    expect(st.alive.c).toBe(true);
    expect(st.alive.a).toBe(false);
    expect(st.winner).toBe('pueblo');
  });
  it('anciano aguanta el primer ataque', () => {
    const st = game(['lobo', 'anciano', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    night(st, { a: 'b' });
    expect(st.alive.b).toBe(true);
    toVote(st);
    for (const p of living(st)) act(st, p, { t: 'vote', target: 'nadie' }, no);
    night(st, { a: 'b' });
    expect(st.alive.b).toBe(false);
  });
  it('tonto del pueblo: lo echan, se queda y pierde el voto', () => {
    const st = game(['lobo', 'tonto', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    night(st, { a: 'c' });
    toVote(st);
    for (const p of living(st)) act(st, p, { t: 'vote', target: p === 'b' ? 'a' : 'b' }, no);
    expect(st.alive.b).toBe(true);
    expect(view(st, 'b').me.canVote).toBe(false);
  });
  it('el voto del alcalde vale doble', () => {
    const st = game(['lobo', 'alcalde', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    night(st, { a: 'c' });
    toVote(st);
    act(st, 'b', { t: 'vote', target: 'a' }, no); // 2 votos
    act(st, 'a', { t: 'vote', target: 'd' }, no);
    act(st, 'd', { t: 'vote', target: 'e' }, no);
    act(st, 'e', { t: 'vote', target: 'f' }, no);
    act(st, 'f', { t: 'vote', target: 'nadie' }, no);
    expect(st.alive.a).toBe(false); // 2 votos contra 1 de cada otro: sin el doble, habría empate
  });
  it('niña curiosa: espía a quién eligieron los lobos', () => {
    const st = game(['lobo', 'nina', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    night(st, { a: 'c', b: SPY });
    expect(notes(st, 'b')).toContain('eligieron a {{c}}');
  });
  it('hermanos se conocen', () => {
    const st = game(['lobo', 'hermano', 'hermano', 'aldeano', 'aldeano', 'aldeano']);
    expect(notes(st, 'b')).toContain('{{c}}');
    expect(notes(st, 'c')).toContain('{{b}}');
  });
  it('cupido: si muere un enamorado, el otro muere de pena', () => {
    const st = game(['lobo', 'cupido', 'aldeano', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    expect(view(st, 'b').me.nightTask).toBe('cupid');
    act(st, 'b', { t: 'cupid', a: 'c', b: 'd' }, no);
    night(st, { a: 'c' });
    expect(st.alive.c).toBe(false);
    expect(st.alive.d).toBe(false);
  });
  it('enamorados de bandos distintos ganan si quedan solos', () => {
    const st = game(['lobo', 'cupido', 'aldeano']);
    st.lovers = ['a', 'c'];
    night(st, { a: 'b' });
    expect(st.winner).toBe('enamorados');
  });
});

describe('roles de los lobos', () => {
  it('lobo alfa: muerde y convierte a la víctima en lobo', () => {
    const st = game(['alfa', 'aldeano', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    act(st, 'a', { t: 'bite', v: true }, no);
    night(st, { a: 'b' });
    expect(st.alive.b).toBe(true);
    expect(st.role.b).toBe('lobo');
    expect(view(st, 'b').pack?.wolves).toContain('a');
  });
  it('lobo vidente: no caza, ve el rol exacto', () => {
    const st = game(['lobo', 'lobovidente', 'curandera', 'aldeano', 'aldeano', 'aldeano', 'aldeano']);
    expect(view(st, 'b').me.hunts).toBe(false);
    night(st, { a: 'd', b: 'c' });
    expect(notes(st, 'b')).toContain('Curandera');
  });
  it('lobo solitario: en noches pares caza solo; gana si queda último', () => {
    const st = game(['lobo', 'solitario', 'aldeano']);
    st.day = 1; st.alive.c = false; // queda lobo contra solitario
    st.phase = 'night'; st.day = 2; st.night = {};
    act(st, 'b', { t: 'night', target: 'a' }, no);
    act(st, 'a', { t: 'night', target: view(st, 'a').nightOptions[0] ?? 'b' }, no);
    if (st.phase === 'night') { T += 100_000; tick(st, T); }
    expect(st.winner).toBe('solitario');
  });
});

describe('robustez', () => {
  it('partidas al azar con cada mezcla sugerida terminan', () => {
    for (let n = 5; n <= 10; n++) for (let k = 0; k < 5; k++) {
      const st = create(IDS.slice(0, n));
      act(st, 'a', { t: 'deal' }, host);
      for (const p of st.players) act(st, p, { t: 'ready' }, no);
      let guard = 0;
      while (st.phase !== 'done' && guard++ < 500) { T += 400_000; tick(st, T); }
      expect(st.phase).toBe('done');
    }
  });
});
