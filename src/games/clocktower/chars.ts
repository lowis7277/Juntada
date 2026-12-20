// Personajes de Trouble Brewing (guion para principiantes de Blood on the Clocktower).
// Nombres como los usa la comunidad hispana; texto original en docs/clocktower.md.

export type Kind = 'aldeano' | 'forastero' | 'esbirro' | 'demonio';
export type CharId =
  | 'lavandera' | 'bibliotecario' | 'investigador' | 'cocinero' | 'empatica' | 'adivina' | 'enterrador'
  | 'monje' | 'criacuervos' | 'virgen' | 'cazador' | 'soldado' | 'alcalde'
  | 'mayordomo' | 'borracho' | 'recluso' | 'santo'
  | 'envenenador' | 'espia' | 'dama' | 'baron'
  | 'diablillo';

export interface Char { id: CharId; name: string; kind: Kind; icon: string; text: string; en: string }

const C = (id: CharId, name: string, kind: Kind, icon: string, en: string, text: string): Char => ({ id, name, kind, icon, en, text });

export const CHARS: Record<CharId, Char> = {
  lavandera: C('lavandera', 'Lavandera', 'aldeano', '🧺', 'Washerwoman', 'Empezás sabiendo que 1 de 2 jugadores es un Aldeano en particular.'),
  bibliotecario: C('bibliotecario', 'Bibliotecario', 'aldeano', '📘', 'Librarian', 'Empezás sabiendo que 1 de 2 jugadores es un Forastero en particular (o que no hay ninguno).'),
  investigador: C('investigador', 'Investigador', 'aldeano', '🔍', 'Investigator', 'Empezás sabiendo que 1 de 2 jugadores es un Esbirro en particular.'),
  cocinero: C('cocinero', 'Cocinero', 'aldeano', '👨‍🍳', 'Chef', 'Empezás sabiendo cuántos pares de malos están sentados uno al lado del otro.'),
  empatica: C('empatica', 'Empática', 'aldeano', '💙', 'Empath', 'Cada noche te enterás de cuántos de tus 2 vecinos vivos son malos.'),
  adivina: C('adivina', 'Adivina', 'aldeano', '🔮', 'Fortune Teller', 'Cada noche elegís 2 jugadores y te enterás si alguno es el Demonio. Hay un bueno que para vos cuenta como Demonio.'),
  enterrador: C('enterrador', 'Enterrador', 'aldeano', '⚰️', 'Undertaker', 'Cada noche (menos la primera) te enterás de qué personaje era el ejecutado del día.'),
  monje: C('monje', 'Monje', 'aldeano', '🙏', 'Monk', 'Cada noche (menos la primera) elegís a otro jugador: esa noche el Demonio no lo puede matar.'),
  criacuervos: C('criacuervos', 'Criacuervos', 'aldeano', '🐦‍⬛', 'Ravenkeeper', 'Si morís de noche, te despiertan para elegir un jugador y te enterás de su personaje.'),
  virgen: C('virgen', 'Virgen', 'aldeano', '💍', 'Virgin', 'La primera vez que te nominan, si el que nomina es Aldeano, lo ejecutan en el acto.'),
  cazador: C('cazador', 'Cazador', 'aldeano', '🏹', 'Slayer', 'Una vez por partida, de día y en voz alta, elegís un jugador: si es el Demonio, muere.'),
  soldado: C('soldado', 'Soldado', 'aldeano', '🛡️', 'Soldier', 'El Demonio no te puede matar.'),
  alcalde: C('alcalde', 'Alcalde', 'aldeano', '🏛️', 'Mayor', 'Si quedan 3 vivos y no hay ejecución, gana tu equipo. Si te matan de noche, puede morir otro en tu lugar.'),
  mayordomo: C('mayordomo', 'Mayordomo', 'forastero', '🍽️', 'Butler', 'Cada noche elegís a otro jugador (tu amo): mañana solo podés votar si él también vota.'),
  borracho: C('borracho', 'Borracho', 'forastero', '🍺', 'Drunk', 'No sabés que sos el Borracho: creés que sos un Aldeano, pero no tenés su poder.'),
  recluso: C('recluso', 'Recluso', 'forastero', '🕯️', 'Recluse', 'Podés contar como malo y como Esbirro o Demonio, aunque estés muerto.'),
  santo: C('santo', 'Santo', 'forastero', '🕊️', 'Saint', 'Si te ejecutan, tu equipo pierde.'),
  envenenador: C('envenenador', 'Envenenador', 'esbirro', '🧪', 'Poisoner', 'Cada noche elegís un jugador: queda envenenado esa noche y el día siguiente.'),
  espia: C('espia', 'Espía', 'esbirro', '🎭', 'Spy', 'Cada noche ves el libro del Narrador. Podés contar como bueno y como Aldeano o Forastero, aunque estés muerto.'),
  dama: C('dama', 'Dama Escarlata', 'esbirro', '💋', 'Scarlet Woman', 'Si hay 5 o más vivos y muere el Demonio, te convertís en el Demonio.'),
  baron: C('baron', 'Barón', 'esbirro', '🎩', 'Baron', 'Hay 2 Forasteros más en juego.'),
  diablillo: C('diablillo', 'Diablillo', 'demonio', '🔱', 'Imp', 'Cada noche (menos la primera) elegís un jugador y muere. Si te elegís a vos, un Esbirro se convierte en Diablillo.'),
};

export const ORDER = Object.keys(CHARS) as CharId[];
export const ofKind = (k: Kind) => ORDER.filter((c) => CHARS[c].kind === k);
export const KIND_NAME: Record<Kind, [string, string]> = {
  aldeano: ['Aldeano', 'Aldeanos'], forastero: ['Forastero', 'Forasteros'], esbirro: ['Esbirro', 'Esbirros'], demonio: ['Demonio', 'Demonio'],
};
export const isEvilKind = (k: Kind) => k === 'esbirro' || k === 'demonio';

/** Cuántos de cada tipo van según la cantidad de jugadores (sin contar al Narrador). */
export const COUNTS: Record<number, [number, number, number, number]> = {
  5: [3, 0, 1, 1], 6: [3, 1, 1, 1], 7: [5, 0, 1, 1], 8: [5, 1, 1, 1], 9: [5, 2, 1, 1], 10: [7, 0, 2, 1],
  11: [7, 1, 2, 1], 12: [7, 2, 2, 1], 13: [9, 0, 3, 1], 14: [9, 1, 3, 1], 15: [9, 2, 3, 1],
};
export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 15;

/** Cantidades esperadas para un armado (el Barón cambia 2 Aldeanos por 2 Forasteros). */
export function expected(n: number, set: CharId[]): Record<Kind, number> {
  const [a, f, e, d] = COUNTS[n] ?? [0, 0, 0, 0];
  const baron = set.includes('baron') ? 2 : 0;
  return { aldeano: a - baron, forastero: f + baron, esbirro: e, demonio: d };
}
export function countKinds(set: CharId[]): Record<Kind, number> {
  const r: Record<Kind, number> = { aldeano: 0, forastero: 0, esbirro: 0, demonio: 0 };
  for (const c of set) r[CHARS[c].kind]++;
  return r;
}
/** Texto del problema del armado, o null si está bien. */
export function setProblem(n: number, set: CharId[]): string | null {
  if (!COUNTS[n]) return `Se juega de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores, más el Narrador.`;
  if (new Set(set).size !== set.length) return 'Hay un personaje repetido.';
  const want = expected(n, set);
  const have = countKinds(set);
  for (const k of ['aldeano', 'forastero', 'esbirro', 'demonio'] as Kind[]) {
    if (have[k] !== want[k]) return `Van ${want[k]} ${KIND_NAME[k][want[k] === 1 ? 0 : 1]} y elegiste ${have[k]}.`;
  }
  return null;
}

/** Un armado al azar que respeta la tabla. */
export function randomSet(n: number, rnd: () => number = Math.random): CharId[] {
  const take = (list: CharId[], k: number) => {
    const l = list.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.slice(0, k);
  };
  const [, , e] = COUNTS[n];
  const minions = take(ofKind('esbirro'), e);
  const want = expected(n, minions);
  return [...take(ofKind('aldeano'), want.aldeano), ...take(ofKind('forastero'), want.forastero), ...minions, 'diablillo'];
}

/** Orden de la noche (hoja "Orden noches" de Trouble Brewing). */
export const FIRST_NIGHT: (CharId | 'esbirros' | 'demonio')[] = [
  'esbirros', 'demonio', 'envenenador', 'espia', 'lavandera', 'bibliotecario', 'investigador', 'cocinero', 'empatica', 'adivina', 'mayordomo',
];
export const OTHER_NIGHTS: CharId[] = [
  'envenenador', 'monje', 'espia', 'diablillo', 'criacuervos', 'enterrador', 'empatica', 'adivina', 'mayordomo',
];
