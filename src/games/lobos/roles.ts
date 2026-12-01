// Roles de Noche de Lobos, con su peso para el balance.
// Peso positivo: ayuda al pueblo. Negativo: ayuda a los lobos. Una mezcla está equilibrada si suma cerca de 0.

export type Role =
  | 'aldeano' | 'vidente' | 'curandera' | 'cazador' | 'bruja' | 'anciano' | 'tonto' | 'alcalde' | 'nina' | 'hermano' | 'licantropo' | 'cupido'
  | 'lobo' | 'alfa' | 'lobovidente' | 'traidor' | 'solitario';

export type Team = 'pueblo' | 'lobos' | 'solo';

export interface RoleDef {
  name: string;
  team: Team;
  text: string;
  weight: number;
  /** Cuántos puede haber como máximo (los hermanos van de a dos). */
  max: number;
}

export const ROLES: Record<Role, RoleDef> = {
  aldeano: { name: 'Aldeano', team: 'pueblo', weight: 1, max: 10, text: 'No tenés poderes: tenés intuición. Encontrá a los lobos y votalos de día.' },
  vidente: { name: 'Vidente', team: 'pueblo', weight: 7, max: 1, text: 'Cada noche mirás a un jugador y descubrís si es lobo.' },
  curandera: { name: 'Curandera', team: 'pueblo', weight: 3, max: 1, text: 'Cada noche protegés a alguien de los lobos (podés ser vos). No a la misma persona dos noches seguidas.' },
  cazador: { name: 'Cazador', team: 'pueblo', weight: 3, max: 1, text: 'Si te matan, antes de caer le disparás a alguien.' },
  bruja: { name: 'Bruja', team: 'pueblo', weight: 4, max: 1, text: 'Tenés una poción para salvar a la víctima de los lobos y otra para matar a quien quieras. Una vez cada una en toda la partida.' },
  anciano: { name: 'Anciano', team: 'pueblo', weight: 2, max: 1, text: 'Sos duro de roer: aguantás el primer ataque de los lobos.' },
  tonto: { name: 'Tonto del pueblo', team: 'pueblo', weight: 1, max: 1, text: 'Si el pueblo te echa, se dan cuenta de que sos inofensivo y te quedás, pero ya no podés votar.' },
  alcalde: { name: 'Alcalde', team: 'pueblo', weight: 2, max: 1, text: 'Tu voto vale doble. Usalo bien.' },
  nina: { name: 'Niña curiosa', team: 'pueblo', weight: 2, max: 1, text: 'De noche podés espiar a quién eligen los lobos. Pero 1 de cada 3 veces te descubren.' },
  hermano: { name: 'Hermano', team: 'pueblo', weight: 2, max: 2, text: 'Son dos hermanos y se conocen: podés confiar en el otro.' },
  licantropo: { name: 'Licántropo', team: 'pueblo', weight: -1, max: 1, text: 'Sos del pueblo, pero la vidente te ve como lobo. Mala suerte.' },
  cupido: { name: 'Cupido', team: 'pueblo', weight: -3, max: 1, text: 'La primera noche unís a dos enamorados. Si uno muere, el otro muere de pena. Si son de bandos distintos, ganan solos.' },
  lobo: { name: 'Lobo', team: 'lobos', weight: -6, max: 4, text: 'De noche, con la manada, elegís a quién comerse. De día, disimulá.' },
  alfa: { name: 'Lobo alfa', team: 'lobos', weight: -8, max: 1, text: 'Sos de la manada. Una vez por partida podés morder sin matar: la víctima se convierte en lobo.' },
  lobovidente: { name: 'Lobo vidente', team: 'lobos', weight: -7, max: 1, text: 'Sos de la manada, pero no cazás: cada noche descubrís el rol de alguien. Si quedás solo, cazás.' },
  traidor: { name: 'Traidor', team: 'lobos', weight: -3, max: 1, text: 'Ganás con los lobos, pero no sabés quiénes son y para la vidente sos un aldeano.' },
  solitario: { name: 'Lobo solitario', team: 'solo', weight: -5, max: 1, text: 'Cazás con la manada, pero ganás solo si sos el último en pie. Las noches pares cazás por tu cuenta (incluso a un lobo).' },
};

export const ROLE_ORDER: Role[] = ['lobo', 'alfa', 'lobovidente', 'traidor', 'solitario', 'vidente', 'curandera', 'bruja', 'cazador', 'anciano', 'nina', 'hermano', 'alcalde', 'tonto', 'licantropo', 'cupido', 'aldeano'];

/** Roles que cazan con la manada y se conocen entre ellos. */
export const PACK: Role[] = ['lobo', 'alfa', 'lobovidente', 'solitario'];
/** Roles que la vidente ve como lobo. */
export const LOOKS_WOLF: Role[] = ['lobo', 'alfa', 'lobovidente', 'solitario', 'licantropo'];

/** Mezclas sugeridas y equilibradas para cada cantidad de jugadores. */
export const PRESETS: Record<number, Role[]> = {
  5: ['lobo', 'traidor', 'vidente', 'aldeano', 'aldeano'],
  6: ['lobo', 'lobo', 'vidente', 'curandera', 'aldeano', 'aldeano'],
  7: ['lobo', 'lobo', 'vidente', 'curandera', 'cazador', 'aldeano', 'licantropo'],
  8: ['alfa', 'lobo', 'traidor', 'vidente', 'bruja', 'cazador', 'anciano', 'aldeano'],
  9: ['lobo', 'lobo', 'lobovidente', 'vidente', 'curandera', 'cazador', 'hermano', 'hermano', 'aldeano'],
  10: ['lobo', 'lobo', 'lobovidente', 'vidente', 'bruja', 'curandera', 'cazador', 'cupido', 'tonto', 'alcalde'],
};

export const balanceOf = (roles: Role[]) => roles.reduce((s, r) => s + ROLES[r].weight, 0);

export function balanceLabel(b: number): string {
  if (b >= 6) return 'Muy a favor del pueblo';
  if (b >= 3) return 'Un poco a favor del pueblo';
  if (b <= -6) return 'Muy a favor de los lobos';
  if (b <= -3) return 'Un poco a favor de los lobos';
  return 'Equilibrado';
}

/** Por qué una mezcla no sirve (null si sirve). */
export function invalidSet(roles: Role[], n: number): string | null {
  if (roles.length !== n) return roles.length < n ? `Faltan ${n - roles.length} roles.` : `Sobran ${roles.length - n} roles.`;
  const count = (r: Role) => roles.filter((x) => x === r).length;
  if (!roles.some((r) => r === 'lobo' || r === 'alfa' || r === 'lobovidente')) return 'Tiene que haber al menos un lobo.';
  if (count('hermano') === 1) return 'Los hermanos van de a dos.';
  for (const r of Object.keys(ROLES) as Role[]) if (count(r) > ROLES[r].max) return `Como máximo ${ROLES[r].max} ${ROLES[r].name}.`;
  const villagers = roles.filter((r) => ROLES[r].team === 'pueblo').length;
  if (villagers <= roles.length - villagers) return 'Los lobos no pueden arrancar siendo tantos como el pueblo.';
  return null;
}
