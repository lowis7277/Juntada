// Tipos compartidos entre la sala, la red y los juegos.
import type { ComponentType } from 'react';

export type PlayerId = string;

export interface Result { id: PlayerId; score: number }

/** Lo que cada pantalla de juego recibe para hablar con la app. */
export interface GameApi {
  me: PlayerId;
  isHost: boolean;
  debug: boolean;
  name: (id: PlayerId) => string;
  /** Ficha del jugador (color y dibujo), ver lib/looks. */
  look: (id: PlayerId) => number;
  send: (action: object) => void;
  backToRoom: () => void;
  /** Puntos de la noche que dejó este juego (cuando terminó). */
  night: Record<PlayerId, number> | null;
  /** Abre el menú de la sala (terminar, pausa, sonido). Lo usan los juegos con pantalla compacta. */
  openMenu?(): void;
}

/**
 * Un juego. La lógica (create, act, view, isDone, results) corre en el celu del anfitrión;
 * Screen y feedback corren en cada celu con la vista de ese jugador.
 */
export interface GameDef<S = any, V = any> {
  id: string;
  name: string;
  tagline: string;
  min: number;
  max: number;
  /** Si solo vale para algunas cantidades dentro de min y max (por ejemplo, el Truco: 2, 4 o 6). */
  counts?: number[];
  /** ¿Se puede entrar a mitad de partida? */
  lateJoin: boolean;
  Art: ComponentType;
  Rules: ComponentType;
  create(ids: PlayerId[], opts: { debug: boolean }): S;
  /** Aplica una acción. Devuelve true si el estado cambió. */
  act(st: S, pid: PlayerId, action: any, ctx: { isHost: boolean }): boolean;
  /** Lo que ve un jugador. Nunca incluir datos secretos de otros. */
  view(st: S, pid: PlayerId, ctx: { isHost: boolean }): V;
  isDone(st: S): boolean;
  /** Resultado final ordenado de mayor a menor. */
  results(st: S): Result[];
  Screen: ComponentType<{ view: V; api: GameApi }>;
  /**
   * Tablero para el celu (o la tablet) que está en el medio como "mesa": no juega, solo muestra.
   * Recibe la vista de alguien que no juega (nada secreto de nadie). Sin Board, la mesa no se usa.
   */
  Board?: ComponentType<{ view: V; api: GameApi }>;
  /**
   * Pantalla compacta: el juego usa todo el alto. La barra de la sala y la línea de "qué pasa ahora"
   * no se muestran; el juego dibuja su propia línea (con lo de `now`) y un botón que llama a `api.openMenu()`
   * (sala, terminar, pausa y sonido). Si se corta la conexión, la barra de la sala vuelve a aparecer.
   */
  compact?: boolean;
  /** Sonido y vibración cuando cambia la vista. */
  feedback?(prev: V, next: V, api: GameApi): void;
  /**
   * Para juegos con reloj (negociación, votos, reacciones): el anfitrión lo llama cada medio segundo.
   * Devuelve true si el estado cambió (por ejemplo, se venció un plazo).
   */
  tick?(st: S, now: number): boolean;
  /** Para la barra del modo prueba: pescador y rojo (El Pescador) o etiquetas cortas por jugador. */
  debug?(st: S): DebugInfo | null;
  /**
   * El momento del juego. Cuando cambia `key`, todos ven una pantalla corta que lo anuncia
   * ("Cae la noche", "Tu turno"…), con sonido y vibración. Nunca puede depender de un dato secreto
   * de otro jugador: delataría a alguien.
   */
  moment?(view: V, api: GameApi): Moment | null;
  /** Qué está pasando ahora, en una línea, para la barra de arriba ("Caro está jugando…"). */
  now?(view: V, api: GameApi): NowLine | null;
}

export type Tone = 'night' | 'day' | 'gold' | 'red' | 'blue' | 'green';
export interface Moment {
  key: string;
  title: string;
  sub?: string;
  /** Texto chico arriba del título ("Ronda 2", "Noche 3"). */
  eyebrow?: string;
  tone?: Tone;
  /** Jugador que protagoniza el momento: se muestra su ficha. */
  who?: PlayerId;
  /** Más largo y con vibración fuerte, para lo que es para vos (tu turno, te atacan). */
  forMe?: boolean;
}
export interface NowLine { text: string; who?: PlayerId; tone?: Tone; /** Pide atención: algo te toca a vos. */ me?: boolean }

export interface DebugInfo { pescador?: PlayerId; red?: PlayerId; labels?: Record<PlayerId, string> }

/** mesa: este celu queda en el medio, no juega y muestra el tablero del juego. */
export interface RoomPlayer { id: PlayerId; name: string; look?: number; mesa?: boolean }

export interface LastResults {
  game: string;
  results: { id: PlayerId; score: number; rank: number; night: number }[];
}

/** Estado completo de la sala (vive en el anfitrión y se guarda para recuperarlo). */
export interface HostState {
  v: 1;
  code: string;
  hostId: PlayerId;
  players: RoomPlayer[];
  night: Record<PlayerId, number>;
  phase: 'room' | 'game';
  game: { id: string; players: PlayerId[]; st: unknown; awarded: Record<PlayerId, number> | null } | null;
  last: LastResults | null;
  /** Partida en pausa: desde cuándo (hora real) y quién la pausó. */
  pause?: { at: number; by: PlayerId } | null;
  /** Cuánto tiempo estuvo en pausa en total: el reloj de los juegos lo descuenta. */
  pausedTotal?: number;
}

export interface RoomView {
  code: string;
  hostId: PlayerId;
  phase: 'room' | 'game';
  debug: boolean;
  players: { id: PlayerId; name: string; look: number; online: boolean; inGame: boolean; mesa: boolean }[];
  night: Record<PlayerId, number>;
  last: LastResults | null;
  gameId: string | null;
  /** Partida en pausa y quién la pausó. */
  paused: { by: PlayerId } | null;
}

// ---------- mensajes ----------
export interface ViewMsg { t: 'view'; me: PlayerId; room: RoomView; game: unknown; awarded: Record<PlayerId, number> | null }
export interface ByeMsg {
  t: 'bye';
  why: 'full' | 'kicked' | 'closed' | 'version';
  /** Con why 'version': la versión del anfitrión (BUILD.at), para saber quién tiene que actualizar. */
  hostV?: number;
}
/** Los dibujos de las fichas, aparte de las vistas (se mandan solo cuando cambian). */
export interface PicsMsg { t: 'pics'; pics: Record<PlayerId, string> }
export type HostToClient = ViewMsg | ByeMsg | PicsMsg | { t: 'ping' };

export type HubAction =
  | { t: 'hub'; a: 'start'; game: string }
  | { t: 'hub'; a: 'end' }
  | { t: 'hub'; a: 'kick'; id: PlayerId }
  | { t: 'hub'; a: 'leave' }
  /** Usar este celu como mesa (o dejar de usarlo). Solo en la sala. */
  | { t: 'hub'; a: 'mesa'; on: boolean }
  /** Cualquiera puede pausar o seguir la partida (alguien va al baño, llega la comida). */
  | { t: 'hub'; a: 'pause' }
  | { t: 'hub'; a: 'resume' };
export type ClientToHost =
  /** v: versión del jugador (BUILD.at). Los jugadores que viven en el celu del anfitrión no la mandan. */
  | { t: 'hello'; pid?: PlayerId; name: string; v?: number; look?: number; pic?: string | null }
  /** Cambiar el dibujo de la ficha (null = volver al dibujito de siempre). */
  | { t: 'pic'; pic: string | null }
  /** Cambiar la ficha desde la sala. */
  | { t: 'look'; look: number }
  | { t: 'act'; a: object }
  | { t: 'pong' }
  | HubAction;

export type NetStatus = 'connecting' | 'online' | 'reconnecting' | 'nohost' | 'taken' | 'error';
