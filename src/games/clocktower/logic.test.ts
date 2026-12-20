import { beforeEach, describe, expect, it } from 'vitest';
import { COUNTS, randomSet, setProblem, type CharId } from './chars';
import { __setClock, __setRandom, act, create, deal, evilPairs, LEAD, STEP, tick, view, type Action, type State } from './logic';

const H = { isHost: true };
const P = { isHost: false };
let seed = 1;
beforeEach(() => { seed = 1; __setRandom(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }); });

/** Narrador N y jugadores a, b, c… sentados en ese orden, con los personajes dados. */
function game(chars: CharId[], drunkAs?: CharId, faithful = false): State {
  const ids = ['N', ...chars.map((_, i) => String.fromCharCode(97 + i))];
  const st = create(ids);
  if (!faithful) act(st, 'N', { t: 'opts', opts: { handVote: false, narrNight: false } }, H);
  deal(st, chars, drunkAs);
  act(st, 'N', { t: 'start' }, H);
  return st;
}
const N = (st: State, a: Action) => act(st, 'N', a, H);
const step = (st: State) => st.steps[st.cur];
/** Avanza la noche hasta el paso de `key` (salteando los demás). */
function to(st: State, key: string) {
  while (st.phase === 'night' && step(st) && step(st).key !== key) N(st, { t: 'skip', step: st.cur });
  return step(st);
}
function toDay(st: State) { N(st, { t: 'dawn' }); }
function toNight(st: State) { N(st, { t: 'endDay' }); }

const BASIC: CharId[] = ['lavandera', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado'];

describe('armado', () => {
  it('la tabla de cantidades suma la cantidad de jugadores', () => {
    for (const [n, c] of Object.entries(COUNTS)) expect(c.reduce((x, y) => x + y)).toBe(Number(n));
  });
  it('el armado al azar siempre es válido (con o sin Barón)', () => {
    for (let n = 5; n <= 15; n++) for (let k = 0; k < 20; k++) expect(setProblem(n, randomSet(n))).toBeNull();
  });
  it('el Barón pide 2 Forasteros más', () => {
    expect(setProblem(7, ['lavandera', 'empatica', 'cocinero', 'monje', 'soldado', 'baron', 'diablillo'])).toMatch(/Van 3 Aldeanos/);
    expect(setProblem(7, ['lavandera', 'empatica', 'cocinero', 'santo', 'recluso', 'baron', 'diablillo'])).toBeNull();
  });
  it('el Narrador no juega y no se puede repartir un armado inválido', () => {
    const st = create(['N', 'a', 'b', 'c', 'd', 'e']);
    expect(st.seats).toEqual(['a', 'b', 'c', 'd', 'e']);
    st.set = ['lavandera'];
    expect(N(st, { t: 'deal' })).toBe(false);
    N(st, { t: 'random' });
    expect(N(st, { t: 'deal' })).toBe(true);
    expect(st.char.N).toBeUndefined();
  });
  it('el Borracho cree ser un Aldeano que no está en juego', () => {
    const st = game(['borracho', 'empatica', 'envenenador', 'cocinero', 'diablillo'], 'monje');
    expect(view(st, 'a').me.char).toBe('monje');
    expect(view(st, 'a').me.team).toBe('bueno');
    expect(st.char.a).toBe('borracho');
  });
});

describe('primera noche', () => {
  it('sigue el orden de la hoja y con 7 o más avisa a Esbirros y Demonio', () => {
    const st = game(BASIC);
    expect(st.steps.map((s) => s.key)).toEqual(['esbirros', 'demonio', 'envenenador', 'lavandera', 'cocinero', 'empatica']);
    N(st, { t: 'info', step: 0 });
    expect(st.notes.c[0].info).toEqual({ k: 'minions', demon: 'e', minions: ['c'] });
    N(st, { t: 'info', step: 1 });
    const d = st.notes.e[0].info;
    expect(d.k === 'demon' && d.bluffs.length).toBe(3);
    expect(d.k === 'demon' && d.bluffs.some((c) => BASIC.includes(c))).toBe(false);
  });
  it('con menos de 7 no hay info de Esbirros', () => {
    const st = game(['lavandera', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    expect(st.steps[0].key).toBe('envenenador');
  });
  it('la Lavandera recibe info verdadera, y falsa si está envenenada', () => {
    const st = game(BASIC);
    to(st, 'lavandera');
    const s = step(st).sug!.info!;
    expect(s.k).toBe('pair');
    if (s.k === 'pair') expect([st.char[s.a!], st.char[s.b!]]).toContain(s.char);
    const st2 = game(BASIC);
    to(st2, 'envenenador');
    act(st2, 'c', { t: 'pick', step: st2.cur, picks: ['a'] }, P);
    expect(st2.poisoned).toBe('a');
    const f = step(st2).sug!;
    expect(step(st2).key).toBe('lavandera');
    expect(f.truthful).toBe(false);
    if (f.info?.k === 'pair') expect([st2.char[f.info.a!], st2.char[f.info.b!]]).not.toContain(f.info.char);
  });
  it('el Cocinero cuenta pares de malos sentados juntos', () => {
    const st = game(['lavandera', 'envenenador', 'diablillo', 'cocinero', 'empatica']);
    expect(evilPairs(st)).toBe(1);
    to(st, 'cocinero');
    expect(step(st).sug!.info).toEqual({ k: 'num', n: 1 });
  });
  it('la Adivina: sí con el Demonio o con la cortina de humo', () => {
    const st = game(['adivina', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    st.redHerring = 'g';
    to(st, 'adivina');
    act(st, 'a', { t: 'pick', step: st.cur, picks: ['e', 'b'] }, P);
    expect(step(st).sug!.info).toEqual({ k: 'yesno', yes: true });
    N(st, { t: 'info', step: st.cur });
    expect(st.notes.a.at(-1)!.info).toEqual({ k: 'yesno', yes: true });
    const st2 = game(['adivina', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    st2.redHerring = 'g';
    to(st2, 'adivina');
    act(st2, 'a', { t: 'pick', step: st2.cur, picks: ['g', 'b'] }, P);
    expect(step(st2).sug!.info).toEqual({ k: 'yesno', yes: true });
    const st3 = game(['adivina', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    st3.redHerring = 'g';
    to(st3, 'adivina');
    act(st3, 'a', { t: 'pick', step: st3.cur, picks: ['c', 'b'] }, P);
    expect(step(st3).sug!.info).toEqual({ k: 'yesno', yes: false });
  });
  it('el Narrador puede cambiar la info antes de mandarla', () => {
    const st = game(BASIC);
    to(st, 'empatica');
    N(st, { t: 'info', step: st.cur, info: { k: 'num', n: 2 } });
    expect(st.notes.b.at(-1)!.info).toEqual({ k: 'num', n: 2 });
  });
  it('un jugador no puede elegir por otro ni en un paso que no es el suyo', () => {
    const st = game(BASIC);
    to(st, 'envenenador');
    expect(act(st, 'a', { t: 'pick', step: st.cur, picks: ['b'] }, P)).toBe(false);
    expect(act(st, 'c', { t: 'pick', step: st.cur, picks: ['b', 'd'] }, P)).toBe(false);
  });
});

describe('otras noches', () => {
  function night2(chars = BASIC) { const st = game(chars); toDay(st); toNight(st); return st; }
  it('el Diablillo mata y se anuncia al amanecer', () => {
    const st = night2();
    to(st, 'diablillo');
    act(st, 'e', { t: 'pick', step: st.cur, picks: ['a'] }, P);
    expect(step(st).sug!.kill!.victim).toBe('a');
    N(st, { t: 'kill', step: st.cur, victim: 'a' });
    expect(st.alive.a).toBe(true);
    expect(view(st, 'b').alive.a).toBe(true);
    toDay(st);
    expect(st.alive.a).toBe(false);
    expect(st.dawn).toEqual(['a']);
    expect(st.ghost.a).toBe(true);
  });
  it('el Monje protege y el Soldado no muere', () => {
    const st = night2();
    to(st, 'monje');
    act(st, 'f', { t: 'pick', step: st.cur, picks: ['a'] }, P);
    to(st, 'diablillo');
    act(st, 'e', { t: 'pick', step: st.cur, picks: ['a'] }, P);
    expect(step(st).sug!.kill!.victim).toBeNull();
    const st2 = night2();
    to(st2, 'diablillo');
    act(st2, 'e', { t: 'pick', step: st2.cur, picks: ['g'] }, P);
    expect(step(st2).sug!.kill!.victim).toBeNull();
  });
  it('el Monje no puede elegirse a sí mismo', () => {
    const st = night2();
    to(st, 'monje');
    expect(act(st, 'f', { t: 'pick', step: st.cur, picks: ['f'] }, P)).toBe(false);
  });
  it('si el Diablillo se mata, un Esbirro pasa a ser Diablillo', () => {
    const st = night2();
    to(st, 'diablillo');
    act(st, 'e', { t: 'pick', step: st.cur, picks: ['e'] }, P);
    expect(step(st).sug!.kill).toMatchObject({ victim: 'e', newImp: 'c' });
    N(st, { t: 'kill', step: st.cur, victim: 'e', newImp: 'c' });
    toDay(st);
    expect(st.winner).toBeNull();
    expect(st.char.c).toBe('diablillo');
    expect(view(st, 'c').me.char).toBe('diablillo');
    expect(st.notes.c.at(-1)!.info).toEqual({ k: 'became', char: 'diablillo' });
  });
  it('el Criacuervos que muere esa noche elige y ve un personaje', () => {
    const st = night2(['criacuervos', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    to(st, 'diablillo');
    act(st, 'e', { t: 'pick', step: st.cur, picks: ['a'] }, P);
    N(st, { t: 'kill', step: st.cur, victim: 'a' });
    expect(step(st).key).toBe('criacuervos');
    act(st, 'a', { t: 'pick', step: st.cur, picks: ['c'] }, P);
    N(st, { t: 'info', step: st.cur });
    expect(st.notes.a.at(-1)!.info).toEqual({ k: 'char', pid: 'c', char: 'envenenador' });
  });
  it('el Enterrador ve al ejecutado del día', () => {
    const st = game(['enterrador', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    act(st, 'a', { t: 'nominate', target: 'c' }, P);
    for (const p of ['a', 'b', 'd', 'f']) act(st, p, { t: 'vote', i: 0, yes: true }, P);
    N(st, { t: 'close' });
    toNight(st);
    expect(st.alive.c).toBe(false);
    to(st, 'enterrador');
    expect(step(st).sug!.info).toEqual({ k: 'char', pid: 'c', char: 'envenenador' });
  });
});

describe('día y votos', () => {
  it('hace falta la mitad de los vivos; el empate no ejecuta', () => {
    const st = game(BASIC);
    toDay(st);
    expect(view(st, 'a').need).toBe(4);
    act(st, 'a', { t: 'nominate', target: 'c' }, P);
    for (const p of ['a', 'b', 'd', 'f']) act(st, p, { t: 'vote', i: 0, yes: true }, P);
    N(st, { t: 'close' });
    expect(st.block).toBe('c');
    act(st, 'b', { t: 'nominate', target: 'd' }, P);
    for (const p of ['a', 'b', 'c', 'e']) act(st, p, { t: 'vote', i: 1, yes: true }, P);
    N(st, { t: 'close' });
    expect(st.block).toBeNull();
    toNight(st);
    expect(st.alive.c && st.alive.d).toBe(true);
  });
  it('cada uno nomina una vez y es nominado una vez por día', () => {
    const st = game(BASIC);
    toDay(st);
    act(st, 'a', { t: 'nominate', target: 'c' }, P);
    N(st, { t: 'close' });
    expect(act(st, 'a', { t: 'nominate', target: 'd' }, P)).toBe(false);
    expect(act(st, 'b', { t: 'nominate', target: 'c' }, P)).toBe(false);
  });
  it('el muerto vota una sola vez en toda la partida', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'grim', pid: 'a', op: 'kill' });
    act(st, 'b', { t: 'nominate', target: 'c' }, P);
    act(st, 'a', { t: 'vote', i: 0, yes: true }, P);
    N(st, { t: 'close' });
    expect(st.ghost.a).toBe(false);
    act(st, 'd', { t: 'nominate', target: 'e' }, P);
    expect(act(st, 'a', { t: 'vote', i: 1, yes: true }, P)).toBe(false);
  });
  it('los muertos no nominan', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'grim', pid: 'a', op: 'kill' });
    expect(act(st, 'a', { t: 'nominate', target: 'c' }, P)).toBe(false);
  });
  it('la Virgen ejecuta al Aldeano que la nomina', () => {
    const st = game(['virgen', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    act(st, 'b', { t: 'nominate', target: 'a' }, P);
    expect(st.alive.b).toBe(false);
    expect(st.executedToday).toBe(true);
    expect(act(st, 'd', { t: 'nominate', target: 'c' }, P)).toBe(false);
  });
  it('la Virgen no hace nada si la nomina un malo, y pierde el poder igual', () => {
    const st = game(['virgen', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    act(st, 'c', { t: 'nominate', target: 'a' }, P);
    expect(st.alive.c).toBe(true);
    expect(st.virginUsed).toBe(true);
  });
  it('el Cazador mata al Demonio y gana el bueno', () => {
    const st = game(['cazador', 'empatica', 'santo', 'cocinero', 'diablillo']);
    toDay(st);
    act(st, 'a', { t: 'slay', target: 'e' }, P);
    expect(st.winner).toBe('bueno');
  });
  it('el Cazador borracho falla y gasta el disparo', () => {
    const st = game(['borracho', 'empatica', 'envenenador', 'cocinero', 'diablillo'], 'cazador');
    toDay(st);
    expect(view(st, 'a').me.canSlay).toBe(true);
    act(st, 'a', { t: 'slay', target: 'e' }, P);
    expect(st.alive.e).toBe(true);
    expect(view(st, 'a').me.canSlay).toBe(false);
  });
  it('si ejecutan al Santo gana el malo', () => {
    const st = game(['santo', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'execute', pid: 'a' });
    expect(st.winner).toBe('malo');
  });
  it('si muere el Demonio con 5 o más vivos, la Dama Escarlata lo reemplaza', () => {
    const st = game(['dama', 'empatica', 'lavandera', 'cocinero', 'diablillo', 'monje']);
    toDay(st);
    N(st, { t: 'execute', pid: 'e' });
    expect(st.winner).toBeNull();
    expect(st.char.a).toBe('diablillo');
  });
  it('con 2 vivos gana el malo', () => {
    const st = game(['lavandera', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'grim', pid: 'a', op: 'kill' });
    N(st, { t: 'grim', pid: 'b', op: 'kill' });
    N(st, { t: 'execute', pid: 'd' });
    expect(st.winner).toBe('malo');
  });
  it('el Alcalde gana con 3 vivos y sin ejecución', () => {
    const st = game(['alcalde', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'grim', pid: 'b', op: 'kill' });
    N(st, { t: 'grim', pid: 'd', op: 'kill' });
    toNight(st);
    expect(st.winner).toBe('bueno');
  });
});

describe('lo que ve cada uno', () => {
  it('solo el Narrador ve el libro', () => {
    const st = game(BASIC);
    expect(view(st, 'N').grim?.rows.length).toBe(7);
    for (const p of st.seats) {
      const v = view(st, p);
      expect(v.grim).toBeNull();
      expect(v.reveal).toBeNull();
      const txt = JSON.stringify(v);
      for (const q of st.seats) if (q !== p) expect(txt.includes(`"${st.char[q]}"`) && st.char[q] !== v.me.char && !JSON.stringify(v.me.notes).includes(st.char[q])).toBe(false);
    }
  });
  it('el Borracho nunca ve que es el Borracho', () => {
    const st = game(['borracho', 'empatica', 'envenenador', 'cocinero', 'diablillo'], 'monje');
    expect(JSON.stringify(view(st, 'a'))).not.toContain('borracho');
  });
  it('solo el despertado ve su tarea de noche', () => {
    const st = game(BASIC);
    to(st, 'envenenador');
    expect(view(st, 'c').task?.key).toBe('envenenador');
    for (const p of ['a', 'b', 'd', 'e', 'f', 'g']) expect(view(st, p).task).toBeNull();
  });
  it('al final se ven todos los personajes', () => {
    const st = game(['santo', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'execute', pid: 'a' });
    expect(view(st, 'b').reveal?.length).toBe(5);
    expect(view(st, 'c').won).toBe(true);
  });
});

describe('forma fiel: mano alzada y noche en el celu del Narrador', () => {
  it('viene marcada de entrada', () => {
    expect(create(['N', 'a', 'b', 'c', 'd', 'e']).opts).toEqual({ handVote: true, narrNight: true });
  });
  it('se vota en el orden del reloj, terminando en el nominado', () => {
    const st = game(BASIC, undefined, true);
    toDay(st);
    act(st, 'a', { t: 'nominate', target: 'c' }, P);
    expect(st.noms[0].order).toEqual(['d', 'e', 'f', 'g', 'a', 'b', 'c']);
    expect(act(st, 'd', { t: 'vote', i: 0, yes: true }, P)).toBe(false);
    let t = 1000;
    __setClock(() => t);
    for (const p of ['d', 'e', 'f', 'a', 'c']) act(st, p, { t: 'raise', up: true }, P);
    N(st, { t: 'clock' });
    t += LEAD + STEP; tick(st, t);
    expect(st.noms[0].votes.d).toBe(true);
    // d ya votó: no puede bajar la mano. e todavía sí.
    expect(act(st, 'd', { t: 'raise', up: false }, P)).toBe(false);
    expect(act(st, 'e', { t: 'raise', up: false }, P)).toBe(true);
    // El Narrador le levanta la mano a b (no tiene celu).
    N(st, { t: 'raise', up: true, pid: 'b' });
    t += STEP * 10; tick(st, t);
    expect(st.noms[0].open).toBe(false);
    expect(Object.keys(st.noms[0].votes).filter((q) => st.noms[0].votes[q])).toEqual(['d', 'f', 'a', 'b', 'c']);
    expect(st.noms[0].count).toBe(5);
    expect(st.block).toBe('c');
  });
  it('los muertos sin voto no entran en la ronda', () => {
    const st = game(BASIC, undefined, true);
    toDay(st);
    N(st, { t: 'grim', pid: 'd', op: 'kill' });
    N(st, { t: 'grim', pid: 'd', op: 'ghost' });
    act(st, 'a', { t: 'nominate', target: 'c' }, P);
    expect(st.noms[0].order).not.toContain('d');
  });
  it('de noche los jugadores no tienen nada en el celu: elige el Narrador', () => {
    const st = game(BASIC, undefined, true);
    to(st, 'envenenador');
    expect(view(st, 'c').task).toBeNull();
    expect(act(st, 'c', { t: 'pick', step: st.cur, picks: ['a'] }, P)).toBe(false);
    expect(N(st, { t: 'pick', step: st.cur, picks: ['a'] })).toBe(true);
    expect(st.poisoned).toBe('a');
    N(st, { t: 'info', step: st.cur });
    expect(view(st, 'a').me.notes).toEqual([]);
  });
  it('si la Dama Escarlata pasa a ser Diablillo, se le avisa al Narrador', () => {
    const st = game(['dama', 'empatica', 'lavandera', 'cocinero', 'diablillo', 'monje'], undefined, true);
    toDay(st);
    N(st, { t: 'execute', pid: 'e' });
    expect(view(st, 'N').grim!.alerts.at(-1)).toContain('ahora es el Diablillo');
    expect(view(st, 'a').grim).toBeNull();
  });
});
