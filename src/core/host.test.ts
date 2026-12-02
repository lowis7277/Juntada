import { describe, expect, it, vi } from 'vitest';
import { Host } from './host';
import type { GameDef, HostToClient, ViewMsg } from './types';
import { GAMES } from '../games';
import type { State, View } from '../games/pescador/logic';

/** Sala de prueba sin red: todos los jugadores viven "en este celu". */
function room(n: number) {
  const h = new Host({ code: 'TEST', hostId: 'p0', debug: true });
  const inbox: Record<string, HostToClient[]> = {};
  const ids = Array.from({ length: n }, (_, i) => 'p' + i);
  ids.forEach((id) => { inbox[id] = []; h.attachLocal(id, (m) => inbox[id].push(m)); });
  ids.forEach((id, i) => h.receive(id, { t: 'hello', name: 'Jugador ' + i }));
  const last = (id: string) => inbox[id].filter((m): m is ViewMsg => m.t === 'view').at(-1)!;
  return { h, ids, inbox, last };
}

describe('sala', () => {
  it('los nombres repetidos se numeran', () => {
    const h = new Host({ code: 'TEST', hostId: 'a', debug: true });
    h.attachLocal('a', () => {}); h.attachLocal('b', () => {});
    h.receive('a', { t: 'hello', name: 'Fede' });
    h.receive('b', { t: 'hello', name: 'fede' });
    expect(h.H.players.map((p) => p.name)).toEqual(['Fede', 'fede 2']);
  });
  it('solo el anfitrión arranca un juego, y con la cantidad justa de jugadores', () => {
    const r3 = room(3);
    r3.h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    expect(r3.h.H.phase).toBe('room');

    const r4 = room(4);
    r4.h.receive('p1', { t: 'hub', a: 'start', game: 'pescador' });
    expect(r4.h.H.phase).toBe('room');
    r4.h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    expect(r4.h.H.phase).toBe('game');
  });
  it('cada jugador recibe su propia vista del juego', () => {
    const { h, ids, last } = room(5);
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    const st = h.H.game!.st as State;
    const pesc = last(st.r.pesc).game as View;
    expect(pesc.answer).toBeUndefined();
    const reds = ids.filter((id) => (last(id).game as View).color === 'red');
    expect(reds).toEqual([st.r.red]);
  });
});

describe('versiones', () => {
  function withVersion(build: number) {
    const h = new Host({ code: 'TEST', hostId: 'host', debug: true, build });
    const inbox: HostToClient[] = [];
    h.attachLocal('host', () => {});
    h.attachLocal('x', (m) => inbox.push(m));
    h.receive('host', { t: 'hello', name: 'Anfitrión' });
    let newer = 0; h.onNewerSeen = () => { newer++; };
    return { h, inbox, newer: () => newer };
  }
  it('con la misma versión entra', () => {
    const { h, inbox } = withVersion(100);
    h.receive('x', { t: 'hello', name: 'Ana', v: 100 });
    expect(h.H.players.map((p) => p.id)).toContain('x');
    expect(inbox.some((m) => m.t === 'bye')).toBe(false);
  });
  it('con una versión vieja no entra y le avisa que actualice', () => {
    const { h, inbox, newer } = withVersion(100);
    h.receive('x', { t: 'hello', name: 'Ana', v: 50 });
    expect(h.H.players.map((p) => p.id)).not.toContain('x');
    expect(inbox).toContainEqual({ t: 'bye', why: 'version', hostV: 100 });
    expect(newer()).toBe(0);
  });
  it('con una versión más nueva no entra y le avisa al anfitrión', () => {
    const { h, inbox, newer } = withVersion(100);
    h.receive('x', { t: 'hello', name: 'Ana', v: 200 });
    expect(h.H.players.map((p) => p.id)).not.toContain('x');
    expect(inbox).toContainEqual({ t: 'bye', why: 'version', hostV: 100 });
    expect(newer()).toBe(1);
  });
});

describe('puntos de la noche', () => {
  it('3, 2 y 1 a los primeros, con empates compartidos', () => {
    const { h } = room(5);
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    const st = h.H.game!.st as State;
    // Forzamos el final con puntajes conocidos.
    st.scores = { p0: 9, p1: 7, p2: 7, p3: 4, p4: 1 };
    st.r.phase = 'reveal'; st.ti = st.turns - 1;
    h.receive('p0', { t: 'act', a: { t: 'next', ti: st.ti } });
    expect(h.H.night).toEqual({ p0: 3, p1: 2, p2: 2, p3: 0, p4: 0 });
    h.receive('p0', { t: 'hub', a: 'end' });
    expect(h.H.phase).toBe('room');
    expect(h.H.night.p0).toBe(3); // no se suman dos veces
  });
  it('terminar a mitad de partida no reparte puntos', () => {
    const { h } = room(4);
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    h.receive('p0', { t: 'hub', a: 'end' });
    expect(Object.values(h.H.night).every((n) => n === 0)).toBe(true);
  });
});

describe('fichas', () => {
  it('cada uno tiene su ficha y no se repiten colores', () => {
    const h = new Host({ code: 'TEST', hostId: 'a', debug: true });
    ['a', 'b', 'c'].forEach((id) => h.attachLocal(id, () => {}));
    h.receive('a', { t: 'hello', name: 'Ana', look: 15 });
    h.receive('b', { t: 'hello', name: 'Beto', look: 12 }); // mismo color que Ana
    h.receive('c', { t: 'hello', name: 'Caro' });
    const looks = h.view('a').room.players.map((p) => p.look);
    expect(looks[0]).toBe(15);
    expect(new Set(looks.map((l) => Math.floor(l / 10))).size).toBe(3);
  });
});

describe('pausa', () => {
  it('cualquiera pausa: se frena el reloj, no se puede jugar y al seguir el plazo sigue donde estaba', () => {
    vi.useFakeTimers(); vi.setSystemTime(1_000_000);
    try {
      const { h, last } = room(5);
      h.receive('p0', { t: 'hub', a: 'start', game: 'crown' });
      const st = h.H.game!.st as { phase: string; deadline: number };
      expect(st.phase).toBe('seals');
      vi.setSystemTime(1_010_000); // pasan 10 s de los 30 de los sellos
      h.receive('p3', { t: 'hub', a: 'pause' });
      expect(last('p1').room.paused).toEqual({ by: 'p3' });
      vi.setSystemTime(1_600_000); // 10 minutos en pausa
      h.tick(Date.now());
      expect(st.phase).toBe('seals');
      h.receive('p2', { t: 'hub', a: 'resume' });
      expect(last('p1').room.paused).toBeNull();
      vi.setSystemTime(1_615_000); // 15 s más: todavía quedan 5
      h.tick(Date.now());
      expect(st.phase).toBe('seals');
      vi.setSystemTime(1_621_000);
      h.tick(Date.now());
      expect(st.phase).not.toBe('seals');
    } finally { vi.useRealTimers(); }
  });
});

describe('dibujos de las fichas', () => {
  const PIC = 'data:image/webp;base64,' + 'A'.repeat(200);
  it('viajan aparte de las vistas, a todos, y se pueden quitar', () => {
    const { h, inbox } = room(3);
    h.receive('p1', { t: 'pic', pic: PIC });
    const pics = (id: string) => inbox[id].filter((m) => m.t === 'pics').at(-1) as { pics: Record<string, string> } | undefined;
    expect(pics('p0')!.pics).toEqual({ p1: PIC });
    expect(pics('p2')!.pics).toEqual({ p1: PIC });
    expect(JSON.stringify(h.view('p0'))).not.toContain('base64');
    h.receive('p1', { t: 'pic', pic: null });
    expect(pics('p2')!.pics).toEqual({});
  });
  it('al entrar, el dibujo llega con el saludo', () => {
    const { h, inbox } = room(2);
    h.attachLocal('p9', (m) => (inbox.p9 ??= []).push(m));
    h.receive('p9', { t: 'hello', name: 'Nueva', pic: PIC });
    const last = inbox.p0.filter((m) => m.t === 'pics').at(-1) as { pics: Record<string, string> };
    expect(last.pics.p9).toBe(PIC);
  });
  it('no acepta cualquier cosa ni dibujos enormes', () => {
    const { h, inbox } = room(2);
    h.receive('p1', { t: 'pic', pic: 'javascript:alert(1)' });
    h.receive('p1', { t: 'pic', pic: 'data:image/webp;base64,' + 'A'.repeat(20_000) });
    expect(inbox.p0.some((m) => m.t === 'pics' && 'p1' in m.pics)).toBe(false);
  });
});

describe('mesa', () => {
  /** Juego de prueba con tablero: cada uno tiene un secreto y la mesa no lo tiene que ver. */
  const conMesa: GameDef = {
    id: 'conmesa', name: 'Con mesa', tagline: '', min: 2, max: 4, lateJoin: false,
    Art: () => null, Rules: () => null, Screen: () => null, Board: () => null,
    create: (ids) => ({ ids, secret: Object.fromEntries(ids.map((id) => [id, 'secreto de ' + id])) }),
    act: () => false,
    view: (st, pid) => ({ ids: st.ids, mine: st.secret[pid] ?? null }),
    isDone: () => false, results: () => [],
  };
  GAMES.conmesa = conMesa;

  it('la mesa no juega ni cuenta para la cantidad de jugadores', () => {
    const { h, last } = room(4);
    h.receive('p3', { t: 'hub', a: 'mesa', on: true });
    expect(last('p0').room.players.find((p) => p.id === 'p3')!.mesa).toBe(true);
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    expect(h.H.phase).toBe('room');
    h.receive('p3', { t: 'hub', a: 'mesa', on: false });
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    expect(h.H.game!.players).toEqual(['p0', 'p1', 'p2', 'p3']);
  });
  it('en un juego sin tablero la mesa no recibe nada del juego', () => {
    const { h, last } = room(5);
    h.receive('p4', { t: 'hub', a: 'mesa', on: true });
    h.receive('p0', { t: 'hub', a: 'start', game: 'pescador' });
    expect(h.H.game!.players).not.toContain('p4');
    expect(last('p4').game).toBeNull();
  });
  it('con tablero, la mesa recibe la vista de alguien de afuera y no puede jugar', () => {
    const { h, last } = room(3);
    h.receive('p2', { t: 'hub', a: 'mesa', on: true });
    h.receive('p0', { t: 'hub', a: 'start', game: 'conmesa' });
    expect(h.H.game!.players).toEqual(['p0', 'p1']);
    expect(last('p2').game).toEqual({ ids: ['p0', 'p1'], mine: null });
    expect(JSON.stringify(last('p2').game)).not.toContain('secreto');
    const spy = vi.spyOn(conMesa, 'act');
    h.receive('p2', { t: 'act', a: { x: 1 } });
    expect(spy).not.toHaveBeenCalled();
  });
  it('solo se cambia en la sala', () => {
    const { h } = room(3);
    h.receive('p0', { t: 'hub', a: 'start', game: 'conmesa' });
    h.receive('p2', { t: 'hub', a: 'mesa', on: true });
    expect(h.H.players.find((p) => p.id === 'p2')!.mesa).toBeUndefined();
  });
});
