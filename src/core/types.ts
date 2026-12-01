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
  send: (action: object) => void;
  backToRoom: () => void;
  /** Puntos de la noche que dejó este juego (cuando terminó). */
  night: Record<PlayerId, number> | null;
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
  /** Sonido y vibración cuando cambia la vista. */
  feedback?(prev: V, next: V, api: GameApi): void;
  /**
   * Para juegos con reloj (negociación, votos, reacciones): el anfitrión lo llama cada medio segundo.
   * Devuelve true si el estado cambió (por ejemplo, se venció un plazo).
   */
  tick?(st: S, now: number): boolean;
  /** Para la barra del modo prueba: pescador y rojo (El Pescador) o etiquetas cortas por jugador. */
  debug?(st: S): DebugInfo | null;
}

export interface DebugInfo { pescador?: PlayerId; red?: PlayerId; labels?: Record<PlayerId, string> }

export interface RoomPlayer { id: PlayerId; name: string }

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
}

export interface RoomView {
  code: string;
  hostId: PlayerId;
  phase: 'room' | 'game';
  debug: boolean;
  players: { id: PlayerId; name: string; online: boolean; inGame: boolean }[];
  night: Record<PlayerId, number>;
  last: LastResults | null;
  gameId: string | null;
}

// ---------- mensajes ----------
export interface ViewMsg { t: 'view'; me: PlayerId; room: RoomView; game: unknown; awarded: Record<PlayerId, number> | null }
export interface ByeMsg {
  t: 'bye';
  why: 'full' | 'kicked' | 'closed' | 'version';
  /** Con why 'version': la versión del anfitrión (BUILD.at), para saber quién tiene que actualizar. */
  hostV?: number;
}
export type HostToClient = ViewMsg | ByeMsg | { t: 'ping' };

export type HubAction =
  | { t: 'hub'; a: 'start'; game: string }
  | { t: 'hub'; a: 'end' }
  | { t: 'hub'; a: 'kick'; id: PlayerId }
  | { t: 'hub'; a: 'leave' };
export type ClientToHost =
  /** v: versión del jugador (BUILD.at). Los jugadores que viven en el celu del anfitrión no la mandan. */
  | { t: 'hello'; pid?: PlayerId; name: string; v?: number }
  | { t: 'act'; a: object }
  | { t: 'pong' }
  | HubAction;

export type NetStatus = 'connecting' | 'online' | 'reconnecting' | 'nohost' | 'taken' | 'error';
