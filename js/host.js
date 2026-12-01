'use strict';
// El anfitrión: guarda la sala y la partida, recibe las acciones y le manda a cada jugador su propia vista.
// Cada juego se registra en J.games con esta forma:
//   { id, name, tagline, min, max, lateJoin, rulesHTML, art(),
//     create(ids, opts) -> estado, act(estado, pid, accion, {isHost}) -> cambió?,
//     view(estado, pid, {isHost}) -> lo que ve ese jugador, isDone(estado), results(estado) -> [{id, score}],
//     render(root, vista, api), feedback(vistaAnterior, vista, api), debug(estado) }
(function (J) {
  const ROOM_MAX = 10;
  J.ROOM_MAX = ROOM_MAX;
  J.games = J.games || {};
  J.gameOrder = J.gameOrder || [];
  J.registerGame = (G) => { J.games[G.id] = G; if (!J.gameOrder.includes(G.id)) J.gameOrder.push(G.id); };

  class Host {
    constructor({ code, hostId, saved, debug }) {
      this.debug = !!debug;
      this.H = saved || { v: 1, code, hostId, players: [], night: {}, phase: 'room', game: null, last: null };
      this.online = new Set();
      this.local = new Map();
      this.net = null;
    }
    get code() { return this.H.code; }

    out(pid, msg) {
      const f = this.local.get(pid);
      if (f) { f(msg); return; }
      if (this.net) this.net.send(pid, msg);
    }
    attachLocal(pid, fn) { this.local.set(pid, fn); }

    startNet(onStatus) {
      this.net = new J.HostNet(this.H.code, {
        onMsg: (pid, m) => this.receive(pid, m),
        onDrop: (pid) => this.drop(pid),
        onStatus,
      });
      this.net.start();
    }

    receive(pid, m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') return this.join(pid, m.name);
      if (!this.H.players.some((p) => p.id === pid)) return;
      if (m.t === 'act') return this.gameAct(pid, m.a);
      if (m.t === 'hub') return this.hubAct(pid, m);
    }

    join(pid, name) {
      const H = this.H;
      let nm = J.cleanName(name) || 'Jugador';
      let p = H.players.find((x) => x.id === pid);
      if (!p) {
        if (H.players.length >= ROOM_MAX) { this.out(pid, { t: 'bye', why: 'full' }); return; }
        p = { id: pid, name: nm };
        H.players.push(p);
        if (!(pid in H.night)) H.night[pid] = 0;
      }
      const base = nm.slice(0, 13); let n = 2;
      while (H.players.some((x) => x.id !== pid && x.name.toLowerCase() === nm.toLowerCase())) nm = `${base} ${n++}`;
      p.name = nm;
      this.online.add(pid);
      this.changed();
    }

    drop(pid) { if (this.online.delete(pid)) this.changed(); }

    hubAct(pid, m) {
      const H = this.H;
      const isHost = pid === H.hostId;
      if (m.a === 'leave' && !isHost) {
        const playing = H.phase === 'game' && H.game.players.includes(pid);
        if (!playing) H.players = H.players.filter((p) => p.id !== pid);
        this.online.delete(pid);
        if (this.net) this.net.kick(pid);
        this.changed();
        return;
      }
      if (!isHost) return;
      if (m.a === 'start' && H.phase === 'room') {
        const G = J.games[m.game]; if (!G) return;
        const ids = H.players.filter((p) => this.online.has(p.id)).map((p) => p.id);
        if (ids.length < G.min || ids.length > G.max) return;
        H.game = { id: G.id, players: ids, st: G.create(ids, { debug: this.debug }), awarded: null };
        H.phase = 'game';
        this.changed();
      } else if (m.a === 'end' && H.phase === 'game') {
        const g = H.game; const G = J.games[g.id];
        if (G.isDone(g.st) && !g.awarded) this.award();
        H.phase = 'room'; H.game = null;
        this.changed();
      } else if (m.a === 'kick' && H.phase === 'room' && m.id !== H.hostId) {
        this.out(m.id, { t: 'bye', why: 'kicked' });
        H.players = H.players.filter((p) => p.id !== m.id);
        this.online.delete(m.id);
        if (this.net) this.net.kick(m.id);
        this.changed();
      }
    }

    gameAct(pid, a) {
      const H = this.H;
      if (H.phase !== 'game' || !a || typeof a !== 'object') return;
      const g = H.game; const G = J.games[g.id];
      const isHost = pid === H.hostId;
      if (!g.players.includes(pid) && !isHost) return;
      let changed = false;
      try { changed = G.act(g.st, pid, a, { isHost }); } catch (e) { console.error(e); }
      if (!changed) return;
      if (G.isDone(g.st) && !g.awarded) this.award();
      this.changed();
    }

    // Puntos de la noche: 3 al primero, 2 al segundo, 1 al tercero (los empatados reciben lo mismo).
    award() {
      const g = this.H.game; const G = J.games[g.id];
      const res = G.results(g.st);
      const ranks = J.ranks(res);
      const pts = {};
      res.forEach((r, i) => { pts[r.id] = ranks[i] <= 3 ? 4 - ranks[i] : 0; });
      for (const id in pts) this.H.night[id] = (this.H.night[id] || 0) + pts[id];
      g.awarded = pts;
      this.H.last = { game: g.id, results: res.map((r, i) => ({ id: r.id, score: r.score, rank: ranks[i], night: pts[r.id] })) };
    }

    view(pid) {
      const H = this.H; const g = H.game; const G = g && J.games[g.id];
      const inGame = !!(g && g.players.includes(pid));
      let gv = null;
      if (inGame) { try { gv = G.view(g.st, pid, { isHost: pid === H.hostId }); } catch (e) { console.error(e); } }
      return {
        t: 'view',
        me: pid,
        room: {
          code: H.code, hostId: H.hostId, phase: H.phase, debug: this.debug,
          players: H.players.map((p) => ({ id: p.id, name: p.name, online: this.online.has(p.id), inGame: !!(g && g.players.includes(p.id)) })),
          night: H.night, last: H.last, gameId: g ? g.id : null,
        },
        game: gv,
        awarded: g && g.awarded ? g.awarded : null,
      };
    }

    changed() {
      if (!this.debug) J.store.set('host', { at: Date.now(), H: this.H });
      for (const p of this.H.players) {
        if (this.local.has(p.id) || this.online.has(p.id)) this.out(p.id, this.view(p.id));
      }
    }

    debugInfo() {
      const g = this.H.game; if (!g) return null;
      const G = J.games[g.id];
      return G.debug ? G.debug(g.st) : null;
    }

    close() {
      for (const p of this.H.players) if (p.id !== this.H.hostId) this.out(p.id, { t: 'bye', why: 'closed' });
      const net = this.net; this.net = null;
      if (net) setTimeout(() => net.stop(), 400);
      if (!this.debug) J.store.del('host');
    }
  }

  J.Host = Host;
})(window.J);
