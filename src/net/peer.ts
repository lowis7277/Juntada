// Conexión directa entre celus con PeerJS. El anfitrión abre un "peer" con el código de la sala
// y los demás se conectan a él. El servidor público de PeerJS solo presenta a los celus.
import Peer, { type DataConnection } from 'peerjs';
import type { ClientToHost, HostToClient, NetStatus, PlayerId } from '../core/types';
import { BUILD } from '../core/version';

const PREFIX = 'juntada-v1-';
const PING_MS = 3000;
const DEAD_MS = 11000;
const RETRYABLE = ['network', 'server-error', 'socket-error', 'socket-closed'];

type Conn = DataConnection & { _pid?: PlayerId; _seen?: number };

// ---------- anfitrión ----------
export class HostNet {
  private byPid = new Map<PlayerId, Conn>();
  private stopped = false;
  private peer: Peer | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private rt: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private code: string,
    private h: { onMsg: (pid: PlayerId, m: ClientToHost) => void; onDrop: (pid: PlayerId) => void; onStatus: (s: NetStatus) => void },
  ) {}

  start() {
    this.h.onStatus('connecting');
    const peer = (this.peer = new Peer(PREFIX + this.code, { debug: 1 }));
    peer.on('open', () => this.h.onStatus('online'));
    peer.on('connection', (c) => this.accept(c as Conn));
    peer.on('disconnected', () => {
      if (this.stopped || peer.destroyed) return;
      this.h.onStatus('reconnecting');
      setTimeout(() => { if (!this.stopped && !peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch { /* reintenta */ } } }, 1500);
    });
    peer.on('error', (e: { type: string }) => {
      if (this.stopped) return;
      // 'unavailable-id' pasa al recargar: el servidor todavía tiene el código viejo. Reintentamos.
      if (e.type === 'unavailable-id') { this.h.onStatus('taken'); this.restart(3000); }
      else if (RETRYABLE.includes(e.type)) { this.h.onStatus('reconnecting'); this.restart(3000); }
      else console.warn('[host]', e.type, e);
    });
    clearInterval(this.timer);
    this.timer = setInterval(() => this.heartbeat(), PING_MS);
  }

  private restart(ms: number) {
    clearTimeout(this.rt);
    this.rt = setTimeout(() => {
      if (this.stopped) return;
      try { this.peer?.destroy(); } catch { /* nada */ }
      this.start();
    }, ms);
  }

  private accept(c: Conn) {
    c.on('data', (raw) => {
      const m = raw as ClientToHost;
      if (!m || typeof m !== 'object') return;
      c._seen = Date.now();
      if (m.t === 'hello' && typeof m.pid === 'string') {
        const pid = m.pid.slice(0, 24);
        const old = this.byPid.get(pid);
        if (old && old !== c) { try { old.close(); } catch { /* nada */ } }
        c._pid = pid; this.byPid.set(pid, c);
      }
      if (m.t === 'pong') return;
      if (c._pid) this.h.onMsg(c._pid, m);
    });
    c.on('open', () => { c._seen = Date.now(); });
    const gone = () => {
      if (c._pid && this.byPid.get(c._pid) === c) { this.byPid.delete(c._pid); this.h.onDrop(c._pid); }
    };
    c.on('close', gone);
    c.on('error', gone);
  }

  private heartbeat() {
    const now = Date.now();
    for (const [pid, c] of this.byPid) {
      if (now - (c._seen ?? now) > DEAD_MS) { try { c.close(); } catch { /* nada */ } this.byPid.delete(pid); this.h.onDrop(pid); continue; }
      this.send(pid, { t: 'ping' });
    }
  }

  send(pid: PlayerId, msg: HostToClient): boolean {
    const c = this.byPid.get(pid);
    if (c && c.open) { try { void c.send(msg); return true; } catch { /* se cayó */ } }
    return false;
  }

  kick(pid: PlayerId) {
    const c = this.byPid.get(pid);
    this.byPid.delete(pid);
    if (c) setTimeout(() => { try { c.close(); } catch { /* nada */ } }, 300);
  }

  stop() {
    this.stopped = true; clearInterval(this.timer); clearTimeout(this.rt);
    try { this.peer?.destroy(); } catch { /* nada */ }
  }
}

// ---------- jugador ----------
export class ClientNet {
  status: NetStatus = 'connecting';
  fails = 0;
  private conn: DataConnection | null = null;
  private peer: Peer | null = null;
  private stopped = false;
  private lastHeard = 0;
  private watch: ReturnType<typeof setInterval> | undefined;
  private rt: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private code: string,
    private pid: PlayerId,
    private name: string,
    public look: number,
    public pic: string | null,
    private h: { onMsg: (m: HostToClient) => void; onStatus: (s: NetStatus) => void },
  ) {}

  private setStatus(s: NetStatus) { if (this.status !== s) { this.status = s; this.h.onStatus(s); } }

  start() {
    const peer = (this.peer = new Peer({ debug: 1 }));
    peer.on('open', () => this.dial());
    peer.on('disconnected', () => {
      if (this.stopped || peer.destroyed) return;
      setTimeout(() => { if (!this.stopped && !peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch { /* nada */ } } }, 1500);
    });
    peer.on('error', (e: { type: string }) => {
      if (this.stopped) return;
      if (e.type === 'peer-unavailable') { this.fails++; this.setStatus('nohost'); this.retry(2500); }
      else if (RETRYABLE.includes(e.type)) { this.setStatus('reconnecting'); this.rebuild(3000); }
      else console.warn('[client]', e.type, e);
    });
    clearInterval(this.watch);
    this.watch = setInterval(() => {
      if (this.stopped) return;
      if (this.status === 'online' && Date.now() - this.lastHeard > DEAD_MS) { this.setStatus('reconnecting'); this.dial(); }
    }, 2000);
  }

  /** Vuelve a llamar al anfitrión (también al volver a la app). */
  dial() {
    if (this.stopped) return;
    const peer = this.peer;
    if (!peer || peer.destroyed) { this.rebuild(0); return; }
    if (peer.disconnected) { try { peer.reconnect(); } catch { /* nada */ } this.retry(2000); return; }
    if (this.conn) { const old = this.conn; this.conn = null; try { old.close(); } catch { /* nada */ } }
    const c = (this.conn = peer.connect(PREFIX + this.code, { reliable: true }));
    const openT = setTimeout(() => { if (this.conn === c && !c.open) { this.fails++; this.dial(); } }, 8000);
    c.on('open', () => {
      clearTimeout(openT);
      if (this.conn !== c) return;
      this.fails = 0; this.lastHeard = Date.now(); this.setStatus('online');
      void c.send({ t: 'hello', pid: this.pid, name: this.name, look: this.look, pic: this.pic, v: BUILD.at } satisfies ClientToHost);
    });
    c.on('data', (raw) => {
      const m = raw as HostToClient;
      if (this.conn !== c || !m || typeof m !== 'object') return;
      this.lastHeard = Date.now();
      if (m.t === 'ping') { try { void c.send({ t: 'pong' } satisfies ClientToHost); } catch { /* nada */ } return; }
      this.h.onMsg(m);
    });
    const lost = () => { clearTimeout(openT); if (this.conn === c && !this.stopped) { this.setStatus('reconnecting'); this.retry(1500); } };
    c.on('close', lost);
    c.on('error', lost);
  }

  private retry(ms: number) { clearTimeout(this.rt); this.rt = setTimeout(() => this.dial(), ms); }

  private rebuild(ms: number) {
    clearTimeout(this.rt);
    this.rt = setTimeout(() => {
      if (this.stopped) return;
      try { this.peer?.destroy(); } catch { /* nada */ }
      this.start();
    }, ms);
  }

  send(msg: ClientToHost): boolean {
    if (this.conn && this.conn.open) { try { void this.conn.send(msg); return true; } catch { /* se cayó */ } }
    return false;
  }

  stop() {
    this.stopped = true; clearInterval(this.watch); clearTimeout(this.rt);
    try { this.conn?.close(); } catch { /* nada */ }
    try { this.peer?.destroy(); } catch { /* nada */ }
  }
}
