// Reloj de los juegos. Corre como el reloj normal, pero se frena mientras la partida está en pausa:
// así todos los plazos (votos, turnos, negociación) siguen desde donde estaban al retomar.
// Lo maneja el Host; los juegos lo usan en vez de Date.now().

let pausedTotal = 0;
let pausedAt: number | null = null;

export const gameNow = () => (pausedAt ?? Date.now()) - pausedTotal;

/** El Host lo llama al crear o recuperar la sala, y al pausar o seguir. */
export function setGameClock(total: number, at: number | null) { pausedTotal = total; pausedAt = at; }
