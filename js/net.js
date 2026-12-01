'use strict';
// Conexión directa entre celus con PeerJS. El anfitrión abre un "peer" con el código de la sala
// y los demás se conectan a él. El servidor público de PeerJS solo presenta a los celus.
(function (J) {
  const PREFIX = 'juntada-v1-';
  const PING_MS = 3000;
  const DEAD_MS = 11000;
  const hasPeer = () => typeof window.Peer === 'function';
  J.netAvailable = hasPeer;

  // ---------- anfitrión ----------
  class HostNet {
    constructor(code, { onMsg, onDrop, onStatus }) {
      this.code = code; this.onMsg = onMsg; this.onDrop = onDrop; this.onStatus = onStatus;
      this.byPid = new Map(); this.stopped = false; this.peer = null; this.timer = null;
    }
    start() {
      if (!hasPeer()) { this.onStatus('error'); return; }
      this.onStatus('connecting');
      const peer = (this.peer = new window.Peer(PREFIX + this.code, { debug: 1 }));
      peer.on('open', () => this.onStatus('online'));
      peer.on('connection', (c) => this.accept(c));
      peer.on('disconnected', () => {
        if (this.stopped || peer.destroyed) return;
        this.onStatus('reconnecting');
        setTimeout(() => { if (!this.stopped && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { /* reintenta abajo */ } }, 1500);
      });
      peer.on('error', (e) => {
        if (this.stopped) return;
        if (e.type === 'unavailable-id') {
          // Pasa al recargar: el servidor todavía tiene el código viejo. Reintentamos.
          this.onStatus('taken'); this.restart(3000);
        } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
          this.onStatus('reconnecting'); this.restart(3000);
        } else {
          console.warn('[host]', e.type, e);
        }
      });
      clearInterval(this.timer);
      this.timer = setInterval(() => this.heartbeat(), PING_MS);
    }
    restart(ms) {
      clearTimeout(this.rt);
      this.rt = setTimeout(() => {
        if (this.stopped) return;
        try { this.peer && this.peer.destroy(); } catch (e) { /* nada */ }
        this.start();
      }, ms);
    }
    accept(c) {
      c.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        c._seen = Date.now();
        if (m.t === 'hello' && typeof m.pid === 'string') {
          const pid = m.pid.slice(0, 24);
          const old = this.byPid.get(pid);
          if (old && old !== c) { old._replaced = true; try { old.close(); } catch (e) { /* nada */ } }
          c._pid = pid; this.byPid.set(pid, c);
        }
        if (m.t === 'pong') return;
        if (c._pid) this.onMsg(c._pid, m);
      });
      c.on('open', () => { c._seen = Date.now(); });
      const gone = () => {
        if (c._pid && this.byPid.get(c._pid) === c) { this.byPid.delete(c._pid); this.onDrop(c._pid); }
      };
      c.on('close', gone);
      c.on('error', gone);
    }
    heartbeat() {
      const now = Date.now();
      for (const [pid, c] of this.byPid) {
        if (now - (c._seen || now) > DEAD_MS) { try { c.close(); } catch (e) { /* nada */ } this.byPid.delete(pid); this.onDrop(pid); continue; }
        this.send(pid, { t: 'ping' });
      }
    }
    send(pid, msg) {
      const c = this.byPid.get(pid);
      if (c && c.open) { try { c.send(msg); return true; } catch (e) { /* se cayó */ } }
      return false;
    }
    kick(pid) { const c = this.byPid.get(pid); this.byPid.delete(pid); if (c) setTimeout(() => { try { c.close(); } catch (e) { /* nada */ } }, 300); }
    stop() {
      this.stopped = true; clearInterval(this.timer); clearTimeout(this.rt);
      try { this.peer && this.peer.destroy(); } catch (e) { /* nada */ }
    }
  }

  // ---------- jugador ----------
  class ClientNet {
    constructor(code, pid, name, { onMsg, onStatus }) {
      this.code = code; this.pid = pid; this.name = name; this.onMsg = onMsg; this.onStatus = onStatus;
      this.conn = null; this.peer = null; this.stopped = false; this.fails = 0; this.lastHeard = 0; this.status = 'connecting';
    }
    setStatus(s) { if (this.status !== s) { this.status = s; this.onStatus(s); } }
    start() {
      if (!hasPeer()) { this.setStatus('error'); return; }
      const peer = (this.peer = new window.Peer({ debug: 1 }));
      peer.on('open', () => this.dial());
      peer.on('disconnected', () => {
        if (this.stopped || peer.destroyed) return;
        setTimeout(() => { if (!this.stopped && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { /* nada */ } }, 1500);
      });
      peer.on('error', (e) => {
        if (this.stopped) return;
        if (e.type === 'peer-unavailable') { this.fails++; this.setStatus('nohost'); this.retry(2500); }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { this.setStatus('reconnecting'); this.rebuild(3000); }
        else console.warn('[client]', e.type, e);
      });
      clearInterval(this.watch);
      this.watch = setInterval(() => {
        if (this.stopped) return;
        if (this.status === 'online' && Date.now() - this.lastHeard > DEAD_MS) { this.setStatus('reconnecting'); this.dial(); }
      }, 2000);
    }
    dial() {
      if (this.stopped) return;
      const peer = this.peer;
      if (!peer || peer.destroyed) return this.rebuild(0);
      if (peer.disconnected) { try { peer.reconnect(); } catch (e) { /* nada */ } return this.retry(2000); }
      if (this.conn) { const old = this.conn; this.conn = null; try { old.close(); } catch (e) { /* nada */ } }
      const c = (this.conn = peer.connect(PREFIX + this.code, { reliable: true }));
      const openT = setTimeout(() => { if (this.conn === c && !c.open) { this.fails++; this.dial(); } }, 8000);
      c.on('open', () => {
        clearTimeout(openT);
        if (this.conn !== c) return;
        this.fails = 0; this.lastHeard = Date.now(); this.setStatus('online');
        c.send({ t: 'hello', pid: this.pid, name: this.name });
      });
      c.on('data', (m) => {
        if (this.conn !== c || !m || typeof m !== 'object') return;
        this.lastHeard = Date.now();
        if (m.t === 'ping') { try { c.send({ t: 'pong' }); } catch (e) { /* nada */ } return; }
        this.onMsg(m);
      });
      const lost = () => { clearTimeout(openT); if (this.conn === c && !this.stopped) { this.setStatus('reconnecting'); this.retry(1500); } };
      c.on('close', lost);
      c.on('error', lost);
    }
    retry(ms) { clearTimeout(this.rt); this.rt = setTimeout(() => this.dial(), ms); }
    rebuild(ms) {
      clearTimeout(this.rt);
      this.rt = setTimeout(() => {
        if (this.stopped) return;
        try { this.peer && this.peer.destroy(); } catch (e) { /* nada */ }
        this.start();
      }, ms);
    }
    send(msg) {
      if (this.conn && this.conn.open) { try { this.conn.send(msg); return true; } catch (e) { /* se cayó */ } }
      return false;
    }
    stop() {
      this.stopped = true; clearInterval(this.watch); clearTimeout(this.rt);
      try { this.conn && this.conn.close(); } catch (e) { /* nada */ }
      try { this.peer && this.peer.destroy(); } catch (e) { /* nada */ }
    }
  }

  J.HostNet = HostNet;
  J.ClientNet = ClientNet;
})(window.J);
