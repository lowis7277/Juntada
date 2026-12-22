import { beforeEach, describe, expect, it } from 'vitest';
import { COUNTS, randomSet, setProblem, type CharId } from './chars';
import { __setRandom, act, create, deal, evilPairs, setSeats, view, type Action, type State } from './logic';

const H = { isHost: true };
const P = { isHost: false };
let seed = 1;
beforeEach(() => { seed = 1; __setRandom(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }); });

/** Narrador N (el único en la sala) y jugadores a, b, c… sentados en ese orden, con los personajes dados. */
function game(chars: CharId[], drunkAs?: CharId): State {
  const st = create(['N']);
  setSeats(st, chars.map((_, i) => { const id = String.fromCharCode(97 + i); return { id, name: id.toUpperCase() }; }));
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
  it('el Narrador escribe los nombres y no se puede repartir un armado inválido', () => {
    const st = create(['N']);
    for (const n of ['Ana', 'Bruno', 'Caro', 'Dani']) N(st, { t: 'add', name: n });
    expect(st.set).toEqual([]);
    N(st, { t: 'add', name: '  Eli   ' });
    expect(st.seats.map((p) => st.names[p])).toEqual(['Ana', 'Bruno', 'Caro', 'Dani', 'Eli']);
    expect(st.set.length).toBe(5);
    N(st, { t: 'seat', pid: st.seats[4], dir: -1 });
    expect(st.names[st.seats[3]]).toBe('Eli');
    N(st, { t: 'del', pid: st.seats[0] });
    expect(st.seats.length).toBe(4);
    expect(N(st, { t: 'deal' })).toBe(false);
    N(st, { t: 'names', names: ['A', 'B', 'C', 'D', 'E', ''] });
    expect(st.seats.length).toBe(5);
    st.set = ['lavandera'];
    expect(N(st, { t: 'deal' })).toBe(false);
    N(st, { t: 'random' });
    expect(N(st, { t: 'deal' })).toBe(true);
    expect(st.char.N).toBeUndefined();
  });
  it('el Borracho cree ser un Aldeano que no está en juego', () => {
    const st = create(['N']);
    setSeats(st, ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id })));
    deal(st, ['borracho', 'empatica', 'envenenador', 'cocinero', 'diablillo'], 'monje');
    expect(view(st, 'N').grim!.sees.a).toEqual({ char: 'monje', team: 'bueno' });
    expect(st.char.a).toBe('borracho');
  });
  it('al pasar el celu se anota quién ya vio su personaje', () => {
    const st = create(['N']);
    setSeats(st, ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id })));
    deal(st, ['lavandera', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    expect(N(st, { t: 'shown', pid: 'b' })).toBe(true);
    expect(view(st, 'N').grim!.shown).toEqual({ b: true });
    expect(view(st, 'N').grim!.sees.c).toEqual({ char: 'envenenador', team: 'malo' });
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
    N(st2, { t: 'pick', step: st2.cur, picks: ['a'] });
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
    N(st, { t: 'pick', step: st.cur, picks: ['e', 'b'] });
    expect(step(st).sug!.info).toEqual({ k: 'yesno', yes: true });
    N(st, { t: 'info', step: st.cur });
    expect(st.notes.a.at(-1)!.info).toEqual({ k: 'yesno', yes: true });
    const st2 = game(['adivina', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    st2.redHerring = 'g';
    to(st2, 'adivina');
    N(st2, { t: 'pick', step: st2.cur, picks: ['g', 'b'] });
    expect(step(st2).sug!.info).toEqual({ k: 'yesno', yes: true });
    const st3 = game(['adivina', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    st3.redHerring = 'g';
    to(st3, 'adivina');
    N(st3, { t: 'pick', step: st3.cur, picks: ['c', 'b'] });
    expect(step(st3).sug!.info).toEqual({ k: 'yesno', yes: false });
  });
  it('el Narrador puede cambiar la info antes de mandarla', () => {
    const st = game(BASIC);
    to(st, 'empatica');
    N(st, { t: 'info', step: st.cur, info: { k: 'num', n: 2 } });
    expect(st.notes.b.at(-1)!.info).toEqual({ k: 'num', n: 2 });
  });
  it('no se puede elegir de más ni elegirse a sí mismo cuando no vale', () => {
    const st = game(BASIC);
    to(st, 'envenenador');
    expect(N(st, { t: 'pick', step: st.cur, picks: ['b', 'd'] })).toBe(false);
    expect(N(st, { t: 'pick', step: st.cur + 1, picks: ['b'] })).toBe(false);
  });
});

describe('otras noches', () => {
  function night2(chars = BASIC) { const st = game(chars); toDay(st); toNight(st); return st; }
  it('el Diablillo mata y se anuncia al amanecer', () => {
    const st = night2();
    to(st, 'diablillo');
    N(st, { t: 'pick', step: st.cur, picks: ['a'] });
    // Sin nada raro, muere ese y se sigue solo.
    expect(st.dying).toEqual(['a']);
    expect(step(st)?.key).not.toBe('diablillo');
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
    N(st, { t: 'pick', step: st.cur, picks: ['a'] });
    to(st, 'diablillo');
    N(st, { t: 'pick', step: st.cur, picks: ['a'] });
    expect(step(st).sug!.kill!.victim).toBeNull();
    const st2 = night2();
    to(st2, 'diablillo');
    N(st2, { t: 'pick', step: st2.cur, picks: ['g'] });
    expect(step(st2).sug!.kill!.victim).toBeNull();
  });
  it('el Monje no puede elegirse a sí mismo', () => {
    const st = night2();
    to(st, 'monje');
    expect(N(st, { t: 'pick', step: st.cur, picks: ['f'] })).toBe(false);
  });
  it('si el Diablillo se mata, un Esbirro pasa a ser Diablillo', () => {
    const st = night2();
    to(st, 'diablillo');
    N(st, { t: 'pick', step: st.cur, picks: ['e'] });
    expect(step(st).sug!.kill).toMatchObject({ victim: 'e', newImp: 'c' });
    N(st, { t: 'kill', step: st.cur, victim: 'e', newImp: 'c' });
    toDay(st);
    expect(st.winner).toBeNull();
    expect(st.char.c).toBe('diablillo');
    expect(st.notes.c.at(-1)!.info).toEqual({ k: 'became', char: 'diablillo' });
  });
  it('el Criacuervos que muere esa noche elige y ve un personaje', () => {
    const st = night2(['criacuervos', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    to(st, 'diablillo');
    N(st, { t: 'pick', step: st.cur, picks: ['a'] });
    N(st, { t: 'kill', step: st.cur, victim: 'a' });
    expect(step(st).key).toBe('criacuervos');
    N(st, { t: 'pick', step: st.cur, picks: ['c'] });
    N(st, { t: 'info', step: st.cur });
    expect(st.notes.a.at(-1)!.info).toEqual({ k: 'char', pid: 'c', char: 'envenenador' });
  });
  it('el Enterrador ve al ejecutado del día', () => {
    const st = game(['enterrador', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    N(st, { t: 'nominate', target: 'c', by: 'a' });
    N(st, { t: 'tally', yes: ['a', 'b', 'd', 'f'] });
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
    N(st, { t: 'nominate', target: 'c', by: 'a' });
    N(st, { t: 'tally', yes: ['a', 'b', 'd', 'f'] });
    expect(st.block).toBe('c');
    N(st, { t: 'nominate', target: 'd', by: 'b' });
    N(st, { t: 'tally', yes: ['a', 'b', 'c', 'e'] });
    expect(st.block).toBeNull();
    toNight(st);
    expect(st.alive.c && st.alive.d).toBe(true);
  });
  it('cada uno nomina una vez y es nominado una vez por día', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'nominate', target: 'c', by: 'a' });
    N(st, { t: 'tally', yes: [] });
    expect(N(st, { t: 'nominate', target: 'd', by: 'a' })).toBe(false);
    expect(N(st, { t: 'nominate', target: 'c', by: 'b' })).toBe(false);
  });
  it('el muerto vota una sola vez en toda la partida', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'grim', pid: 'a', op: 'kill' });
    N(st, { t: 'nominate', target: 'c', by: 'b' });
    N(st, { t: 'tally', yes: ['a'] });
    expect(st.ghost.a).toBe(false);
    expect(st.noms[0].count).toBe(1);
    N(st, { t: 'nominate', target: 'e', by: 'd' });
    expect(st.noms[1].order).not.toContain('a');
    N(st, { t: 'tally', yes: ['a'] });
    expect(st.noms[1].count).toBe(0);
  });
  it('los muertos no nominan', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'grim', pid: 'a', op: 'kill' });
    expect(N(st, { t: 'nominate', target: 'c', by: 'a' })).toBe(false);
  });
  it('la Virgen ejecuta al Aldeano que la nomina', () => {
    const st = game(['virgen', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    N(st, { t: 'nominate', target: 'a', by: 'b' });
    expect(st.alive.b).toBe(false);
    expect(st.executedToday).toBe(true);
    expect(N(st, { t: 'nominate', target: 'c', by: 'd' })).toBe(false);
  });
  it('la Virgen no hace nada si la nomina un malo, y pierde el poder igual', () => {
    const st = game(['virgen', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'soldado']);
    toDay(st);
    N(st, { t: 'nominate', target: 'a', by: 'c' });
    expect(st.alive.c).toBe(true);
    expect(st.virginUsed).toBe(true);
  });
  it('el Cazador mata al Demonio y gana el bueno', () => {
    const st = game(['cazador', 'empatica', 'santo', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'slay', by: 'a', target: 'e' });
    expect(st.winner).toBe('bueno');
  });
  it('el Cazador solo mata al Demonio, o al Recluso si el Narrador dice que cuenta como Demonio', () => {
    const st = game(['cazador', 'recluso', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'slay', by: 'd', target: 'c' });
    expect(st.alive.c).toBe(true);
    N(st, { t: 'slay', by: 'a', target: 'b', asDemon: true });
    expect(st.alive.b).toBe(false);
    expect(st.winner).toBeNull();
    const st2 = game(['cazador', 'recluso', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st2);
    N(st2, { t: 'slay', by: 'a', target: 'c' });
    expect(st2.alive.c).toBe(true);
    expect(N(st2, { t: 'slay', by: 'a', target: 'e' })).toBe(false);
  });
  it('el Cazador borracho falla y gasta el disparo', () => {
    const st = game(['borracho', 'empatica', 'envenenador', 'cocinero', 'diablillo'], 'cazador');
    toDay(st);
    N(st, { t: 'slay', by: 'a', target: 'e' });
    expect(st.alive.e).toBe(true);
    expect(N(st, { t: 'slay', by: 'a', target: 'e' })).toBe(false);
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

describe('solo el Narrador usa la app', () => {
  it('nadie más puede hacer nada', () => {
    const st = create(['N', 'x']);
    expect(act(st, 'x', { t: 'add', name: 'Ana' }, P)).toBe(false);
    expect(N(st, { t: 'add', name: 'Ana' })).toBe(true);
  });
  it('los demás de la sala no ven el libro ni los personajes', () => {
    const st = create(['N', 'x']);
    setSeats(st, ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, name: id })));
    deal(st, BASIC);
    expect(view(st, 'N').grim?.rows.length).toBe(7);
    const v = view(st, 'x');
    expect(v.grim).toBeNull();
    for (const c of BASIC) expect(JSON.stringify(v)).not.toContain(`"${c}"`);
  });
  it('se vota en el orden del reloj, terminando en el nominado', () => {
    const st = game(BASIC);
    toDay(st);
    N(st, { t: 'nominate', target: 'c', by: 'a' });
    expect(st.noms[0].order).toEqual(['d', 'e', 'f', 'g', 'a', 'b', 'c']);
    // El Narrador gira la mano en persona y carga quiénes votaron (solo cuentan los que pueden votar).
    N(st, { t: 'grim', pid: 'g', op: 'kill' });
    N(st, { t: 'grim', pid: 'g', op: 'ghost' });
    N(st, { t: 'tally', yes: ['d', 'f', 'a', 'b', 'c', 'g'] });
    expect(st.noms[0].open).toBe(false);
    expect(st.noms[0].count).toBe(5);
    expect(st.block).toBe('c');
  });
  it('si la Dama Escarlata pasa a ser Diablillo, se le avisa al Narrador', () => {
    const st = game(['dama', 'empatica', 'lavandera', 'cocinero', 'diablillo', 'monje']);
    toDay(st);
    N(st, { t: 'execute', pid: 'e' });
    expect(view(st, 'N').grim!.alerts.at(-1)).toContain('ahora es el Diablillo');
  });
  it('al final se ven todos los personajes', () => {
    const st = game(['santo', 'empatica', 'envenenador', 'cocinero', 'diablillo']);
    toDay(st);
    N(st, { t: 'execute', pid: 'a' });
    expect(view(st, 'N').reveal?.length).toBe(5);
    expect(st.winner).toBe('malo');
  });
});

describe('noche rápida', () => {
  function night2(chars = BASIC) { const st = game(chars); toDay(st); toNight(st); return st; }
  const whole = (st: State) => { const { back: _b, ev: _e, ...rest } = st; return JSON.stringify(rest); };
  const kill = (st: State, p: string) => { to(st, 'diablillo'); return N(st, { t: 'pick', step: st.cur, picks: [p] }); };

  it('frena para avisar solo si pasa algo raro', () => {
    const solo = night2(); kill(solo, 'b'); expect(solo.dying).toEqual(['b']);
    const soldado = night2(); kill(soldado, 'g'); expect([step(soldado).key, soldado.dying]).toEqual(['diablillo', []]);
    const mismo = night2(); kill(mismo, 'e'); expect(step(mismo).key).toBe('diablillo');
    const alcalde = night2(['lavandera', 'empatica', 'envenenador', 'cocinero', 'diablillo', 'monje', 'alcalde']); kill(alcalde, 'g');
    expect([step(alcalde).key, step(alcalde).sug!.kill!.victim]).toEqual(['diablillo', 'g']);
    N(alcalde, { t: 'kill', step: alcalde.cur, victim: 'a' }); expect(alcalde.dying).toEqual(['a']);
    const veneno = night2(); to(veneno, 'envenenador'); N(veneno, { t: 'pick', step: veneno.cur, picks: ['e'] }); kill(veneno, 'a');
    expect([step(veneno).key, step(veneno).sug!.kill!.victim]).toEqual(['diablillo', null]);
  });
  it('deshacer deja todo como estaba, de a un paso', () => {
    const st = night2();
    to(st, 'envenenador'); const s0 = whole(st);
    N(st, { t: 'pick', step: st.cur, picks: ['a'] }); const s1 = whole(st);
    to(st, 'diablillo'); const s2 = whole(st);
    N(st, { t: 'pick', step: st.cur, picks: ['b'] });
    expect(view(st, 'N').grim!.undo).toMatch(/Muere/);
    expect(N(st, { t: 'undo' })).toBe(true); expect(whole(st)).toBe(s2);
    while (whole(st) !== s1) expect(N(st, { t: 'undo' })).toBe(true);
    N(st, { t: 'undo' }); expect(whole(st)).toBe(s0);
  });
  it('deshacer al Diablillo que se mató le devuelve el personaje al Esbirro', () => {
    const st = night2(); kill(st, 'e');
    N(st, { t: 'kill', step: st.cur, victim: 'e', newImp: 'c' }); expect(st.char.c).toBe('diablillo');
    N(st, { t: 'undo' }); expect([st.char.c, st.dying]).toEqual(['envenenador', []]);
  });
  it('de día no se deshace la noche', () => {
    const st = night2(); kill(st, 'a'); toDay(st);
    expect(N(st, { t: 'undo' })).toBe(false);
  });
  it('un doble toque no elige por el personaje siguiente', () => {
    const st = night2(); to(st, 'envenenador'); const i = st.cur;
    N(st, { t: 'pick', step: i, picks: ['a'] }); expect(N(st, { t: 'pick', step: i, picks: ['b'] })).toBe(false);
    expect(st.poisoned).toBe('a');
  });
});
