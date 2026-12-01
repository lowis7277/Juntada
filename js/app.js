'use strict';
// La app: inicio, sala, juegos y modo prueba.
(function (J) {
  const app = document.getElementById('app');
  const bar = document.getElementById('debugbar');
  const SESSION_MAX = 6 * 3600e3;

  if (J.params.has('debug')) J.store.set('debug', true);

  const A = (J.App = {
    pid: J.store.get('pid') || (() => { const id = J.rid(10); J.store.set('pid', id); return id; })(),
    name: J.store.get('name', ''),
    screen: 'home', // home | live
    role: null, // host | client | debug
    host: null, net: null, code: null, status: '',
    view: null, err: '',
    views: {}, sel: null,
    local: {},
    debugOn: !!J.store.get('debug', false),
    installEvt: null,
  });

  const invited = () => (J.params.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const curView = () => (A.role === 'debug' ? A.views[A.sel] : A.view);
  const me = () => (A.role === 'debug' ? A.sel : A.pid);
  const saveSession = () => { if (A.role === 'host' || A.role === 'client') J.store.set('session', { role: A.role, code: A.code, at: Date.now() }); };
  const inviteLink = (code) => `${location.origin}${location.pathname}?sala=${code}`;

  // Junta varios cambios seguidos en un solo redibujo (sin depender de requestAnimationFrame,
  // que se frena cuando la pestaña no está al frente).
  let pending = false;
  const scheduleRender = () => { if (pending) return; pending = true; queueMicrotask(() => { pending = false; render(); }); };

  // ---------- arranque ----------
  function boot() {
    const s = J.store.get('session');
    const fresh = s && Date.now() - s.at < SESSION_MAX;
    if (fresh && s.role === 'host') {
      const saved = J.store.get('host');
      if (saved && saved.H && saved.H.code === s.code && saved.H.hostId === A.pid) return startHost(s.code, saved.H);
    }
    if (fresh && s.role === 'client' && A.name) return startClient(s.code);
    J.store.del('session');
    A.screen = 'home'; render();
  }

  function startHost(code, savedH) {
    A.role = 'host'; A.code = code; A.screen = 'live'; A.view = null; A.err = '';
    const h = (A.host = new J.Host({ code, hostId: A.pid, saved: savedH }));
    h.attachLocal(A.pid, onMsg);
    h.startNet((s) => {
      A.status = s;
      // Un código nuevo que justo está ocupado: pedimos otro.
      if (s === 'taken' && !savedH && h.H.players.length <= 1 && h.H.phase === 'room') {
        h.net.stop(); A.host = null; return startHost(J.newCode());
      }
      scheduleRender();
    });
    h.receive(A.pid, { t: 'hello', name: A.name });
    saveSession(); J.wake.on();
    if (savedH) J.toast('Recuperaste tu sala ' + code);
  }

  function startClient(code) {
    A.role = 'client'; A.code = code; A.screen = 'live'; A.view = null; A.status = 'connecting'; A.err = '';
    A.net = new J.ClientNet(code, A.pid, A.name, { onMsg, onStatus: (s) => { A.status = s; scheduleRender(); } });
    A.net.start();
    saveSession(); J.wake.on();
    if (invited()) history.replaceState(null, '', location.pathname + (J.params.get('p') ? '?p=' + J.params.get('p') : ''));
    render();
  }

  function startDebug(n) {
    A.role = 'debug'; A.code = 'TEST'; A.screen = 'live'; A.views = {}; A.local = {}; A.err = '';
    const h = (A.host = new J.Host({ code: 'TEST', hostId: A.pid, debug: true }));
    const names = ['Ana', 'Bruno', 'Caro', 'Dani', 'Eli', 'Fede', 'Gabi', 'Hugo', 'Ine'];
    const ids = [A.pid];
    for (let i = 0; i < n - 1; i++) ids.push('bot' + i);
    ids.forEach((id) => h.attachLocal(id, (m) => onDebugMsg(id, m)));
    A.sel = A.pid;
    ids.forEach((id, i) => h.receive(id, { t: 'hello', name: i === 0 ? A.name || 'Vos' : names[i - 1] }));
    render();
  }

  function stopAll() {
    if (A.net) A.net.stop();
    A.net = null; A.host = null; A.role = null; A.view = null; A.views = {}; A.code = null; A.status = '';
    J.store.del('session'); J.wake.off(); J.overlay.hide();
    A.screen = 'home';
  }

  // ---------- mensajes ----------
  function onMsg(m) {
    if (m.t === 'view') {
      const prev = A.view; A.view = m;
      feedback(prev, m); saveSession(); scheduleRender();
    } else if (m.t === 'bye') {
      const why = { full: 'La sala está llena.', kicked: 'El anfitrión te sacó de la sala.', closed: 'El anfitrión cerró la sala.' }[m.why] || 'Se cerró la sala.';
      stopAll(); A.err = why; render();
    }
  }
  function onDebugMsg(pid, m) {
    if (m.t !== 'view') return;
    const prev = A.views[pid]; A.views[pid] = m;
    if (pid === A.sel) feedback(prev, m);
    scheduleRender();
  }
  function feedback(prev, v) {
    if (!v.game || !prev || !prev.game || prev.room.gameId !== v.room.gameId) return;
    const G = J.games[v.room.gameId];
    try { G.feedback && G.feedback(prev.game, v.game, api(v)); } catch (e) { console.error(e); }
  }

  A.send = (msg) => {
    if (A.role === 'debug') return A.host.receive(A.sel, msg);
    if (A.role === 'host') return A.host.receive(A.pid, msg);
    if (A.net && !A.net.send(msg)) J.toast('Sin conexión con el anfitrión. Reintentando…');
  };

  function api(v) {
    const id = v.me;
    return {
      me: id,
      isHost: id === v.room.hostId,
      debug: !!v.room.debug,
      name: (pid) => (v.room.players.find((p) => p.id === pid) || {}).name || '¿?',
      send: (a) => A.send({ t: 'act', a }),
      backToRoom: () => A.send({ t: 'hub', a: 'end' }),
      rerender: scheduleRender,
      local: A.local[id] || (A.local[id] = {}),
      night: v.awarded,
    };
  }

  // ---------- pantallas ----------
  function render() {
    renderDebugBar();
    if (A.screen === 'home') return renderHome();
    const v = curView();
    if (!v) return renderConnecting();
    if (v.room.phase === 'game' && v.game) return renderGame(v);
    J.overlay.hide();
    return renderRoom(v);
  }

  function renderHome() {
    const inv = invited();
    app.innerHTML = `
<header class="hero">
  <button class="logo" data-a="logo" aria-label="Juntada">${J.art.logo(72)}</button>
  <div><h1>Juntada</h1><p class="sub">Juegos para jugar en persona, cada uno desde su celu.</p></div>
</header>
<label class="lbl" for="nm">Tu nombre</label>
<input id="nm" class="inp" maxlength="16" autocomplete="nickname" placeholder="Cómo te van a ver" value="${J.esc(A.name)}">
${inv.length === 4 ? `<section class="panel invite"><p>Te invitaron a la sala <span class="code-inline">${inv}</span></p><button class="btn" data-a="join-inv">Entrar a la sala</button></section>` : ''}
<div class="stack"><button class="btn ${inv.length === 4 ? 'ghost' : ''}" data-a="create">Crear sala</button></div>
<label class="lbl" for="cd">¿Te pasaron un código?</label>
<div class="row" style="margin-top:0"><input id="cd" class="inp code-inp" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD"><button class="btn ghost" data-a="join">Unirme</button></div>
<p class="err" role="alert">${J.esc(A.err)}</p>
${A.debugOn ? `<section class="panel debug"><p class="eyebrow">Modo prueba</p><p class="sub" style="margin:6px 0 10px">Una sala falsa en este celu, con botones para ver la pantalla de cada jugador.</p>
<div class="row"><select id="dbgn" aria-label="Cantidad de jugadores">${[4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${n === 5 ? 'selected' : ''}>${n} jugadores</option>`).join('')}</select><button class="btn gold" data-a="debug-start">Probar</button></div>
<button class="btn ghost small" style="margin-top:10px" data-a="debug-off">Desactivar modo prueba</button></section>` : ''}
<details class="how"><summary>¿Cómo funciona?</summary><ol>
<li>Uno crea la sala y les pasa el código, o el link por WhatsApp.</li>
<li>Los demás entran desde su celu. Conviene estar todos en el mismo WiFi.</li>
<li>El anfitrión elige un juego. Al terminar vuelven a la sala y eligen otro.</li>
<li>Cada juego reparte puntos de la noche: 3 al primero, 2 al segundo y 1 al tercero.</li>
</ol></details>
${A.installEvt ? '<div class="stack"><button class="btn ghost small" data-a="install">Instalar la app en este celu</button></div>' : '<p class="install">Tip: desde el menú del navegador, "Agregar a pantalla de inicio" la deja como una app.</p>'}`;
  }

  function renderConnecting() {
    const msg = {
      connecting: 'Conectando…',
      reconnecting: 'Se cortó la conexión. Reconectando…',
      nohost: A.net && A.net.fails >= 3 ? `No encontramos la sala ${A.code}. Revisá el código, o que el anfitrión tenga la app abierta. Seguimos intentando…` : 'Buscando la sala…',
      error: 'No se pudo cargar la conexión. Revisá que tengas internet y recargá.',
      online: 'Entrando…',
    }[A.status] || 'Conectando…';
    app.innerHTML = `
<div class="topbar"><span class="pill">Sala ${J.esc(A.code)}</span></div>
<section class="panel" style="text-align:center;padding:28px 16px">${J.art.fish('gray', 90, 'hb-fish')}<p style="font-weight:800;margin-top:10px">${J.esc(msg)}</p></section>
<div class="stack"><button class="btn ghost" data-a="cancel">Cancelar</button></div>`;
  }

  function topbar(v, inGame) {
    const r = v.room; const isHost = v.me === r.hostId;
    let net = '';
    if (A.role === 'client' && A.status !== 'online') net = '<span class="pill warn">Reconectando…</span>';
    if (A.role === 'host' && A.status && A.status !== 'online') net = `<span class="pill warn">${A.status === 'error' ? 'Sin conexión' : 'Conectando…'}</span>`;
    return `<div class="topbar">
<span class="pill">${r.debug ? 'Prueba' : 'Sala ' + J.esc(r.code)}</span>${net}<span class="grow"></span>
${inGame && isHost ? '<button class="btn ghost small" style="width:auto" data-a="abort">Terminar</button>' : ''}
<button class="iconbtn" data-a="mute" aria-label="${J.fx.muted ? 'Activar sonido' : 'Silenciar'}">${J.art.speaker(J.fx.muted)}</button>
</div>`;
  }

  function renderRoom(v) {
    const r = v.room; const isHost = v.me === r.hostId;
    const online = r.players.filter((p) => p.online);
    const spectating = r.phase === 'game';
    const sorted = r.players.slice().sort((a, b) => (r.night[b.id] || 0) - (r.night[a.id] || 0));
    const anyNight = r.players.some((p) => r.night[p.id]);
    app.innerHTML = `${topbar(v, false)}
${spectating ? `<section class="panel"><h2>Hay una partida en curso</h2><p class="sub" style="margin-top:6px">Están jugando ${J.esc((J.games[r.gameId] || {}).name || '')}. Entrás en la próxima.</p></section>` : ''}
${r.debug ? '' : `<section class="panel code-panel"><p class="eyebrow">Código de la sala</p><div class="code">${J.esc(r.code)}</div>
<div class="row"><a class="btn wa small" href="https://wa.me/?text=${encodeURIComponent('¡Sumate a la juntada! Entrá acá: ' + inviteLink(r.code))}" target="_blank" rel="noopener">Invitar por WhatsApp</a><button class="btn ghost small" data-a="copy">Copiar link</button></div></section>`}
${isHost && !r.debug ? '<p class="note">Sos el anfitrión: la partida vive en tu celu. Dejá la app abierta. Si bloqueás la pantalla o cambiás de app, los demás se desconectan hasta que vuelvas.</p>' : ''}
<section class="panel"><h3>En la sala <span class="count">${online.length} ${J.plural(online.length, 'conectado')}</span></h3>
${anyNight ? '<p class="sub" style="font-size:14px;margin-top:2px">Con el puntaje de la noche</p>' : ''}
<ul class="plist">${sorted.map((p) => `<li class="${p.online ? '' : 'off'}"><span class="dot ${p.online ? '' : 'off'}"></span>
<span class="nm">${J.esc(p.name)}${p.id === v.me ? ' <span class="tag">vos</span>' : ''}${p.id === r.hostId ? ' <span class="tag">anfitrión</span>' : ''}${!p.online ? ' <span class="tag">desconectado</span>' : ''}</span>
${anyNight ? `<span class="np">${r.night[p.id] || 0}</span>` : ''}
${isHost && !spectating && p.id !== r.hostId && !r.debug ? `<button class="iconbtn kick" data-a="kick" data-id="${J.esc(p.id)}" aria-label="Sacar a ${J.esc(p.name)}">×</button>` : ''}</li>`).join('')}</ul></section>
${lastResults(v)}
${spectating ? '' : `<h3 class="sec">Juegos</h3>${J.gameOrder.map((id) => gameCard(J.games[id], isHost, online.length)).join('')}`}
<div class="stack"><button class="btn ghost" data-a="leave">${isHost ? (r.debug ? 'Salir del modo prueba' : 'Cerrar la sala') : 'Salir de la sala'}</button></div>`;
  }

  function gameCard(G, isHost, n) {
    let why = '';
    if (n < G.min) why = `Faltan ${G.min - n} ${J.plural(G.min - n, 'jugador', 'jugadores')} conectados.`;
    else if (n > G.max) why = `Son demasiados: el máximo es ${G.max}.`;
    return `<article class="gcard"><div class="art">${G.art()}</div><div class="body">
<h3>${J.esc(G.name)}</h3><p class="meta">${G.min} a ${G.max} jugadores · ${J.esc(G.tagline)}</p>
<details class="rules"><summary>Cómo se juega</summary>${G.rulesHTML}</details>
${isHost ? `<button class="btn" data-a="start" data-game="${G.id}" ${why ? 'disabled' : ''}>Jugar ${J.esc(G.name)}</button>${why ? `<p class="why">${why}</p>` : ''}` : '<p class="why">El anfitrión elige el juego.</p>'}
</div></article>`;
  }

  function lastResults(v) {
    const L = v.room.last; if (!L) return '';
    const G = J.games[L.game]; const name = (id) => (v.room.players.find((p) => p.id === id) || {}).name || 'Alguien que se fue';
    const top = L.results.filter((x) => x.rank <= 3);
    return `<section class="panel last"><p class="eyebrow">Último juego: ${J.esc(G ? G.name : '')}</p><ul class="plist">${top.map((x) => `<li><span class="np" style="text-align:left">${x.rank}</span><span class="nm">${J.esc(name(x.id))} <span class="tag">${x.score} ${J.plural(x.score, 'punto')}</span></span><span class="tag">+${x.night} noche</span></li>`).join('')}</ul></section>`;
  }

  function renderGame(v) {
    const G = J.games[v.room.gameId];
    app.innerHTML = topbar(v, true) + '<div id="gameRoot"></div>';
    try { G.render(J.$('#gameRoot', app), v.game, api(v)); } catch (e) { console.error(e); J.$('#gameRoot', app).innerHTML = '<p class="err">Algo falló al dibujar el juego.</p>'; }
  }

  function renderDebugBar() {
    if (A.role !== 'debug' || A.screen !== 'live') { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    const v = A.views[A.pid];
    const info = (A.host && A.host.debugInfo()) || {};
    const players = v ? v.room.players : [];
    bar.innerHTML = '<span class="dbg-l">Ver como</span>' + players.map((p) =>
      `<button class="chip ${p.id === A.sel ? 'on' : ''}" data-dbg="${J.esc(p.id)}">${info.pescador === p.id ? J.art.hook(18) : ''}${info.red === p.id ? '<span class="dot red"></span>' : ''}${J.esc(p.name)}</button>`).join('');
  }

  // ---------- eventos ----------
  let logoTaps = 0, logoT = 0;
  function readName() {
    const el = J.$('#nm'); if (el) { A.name = J.cleanName(el.value); J.store.set('name', A.name); }
    if (!A.name) { A.err = 'Poné tu nombre primero.'; render(); const n = J.$('#nm'); n && n.focus(); return false; }
    return true;
  }

  app.addEventListener('input', (e) => {
    if (e.target.id === 'nm') { A.name = J.cleanName(e.target.value); J.store.set('name', A.name); }
    if (e.target.id === 'cd') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  });
  app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cd') J.$('[data-a="join"]').click(); });

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    J.fx.unlock();
    const a = b.dataset.a;
    if (a === 'logo') {
      const now = Date.now(); logoTaps = now - logoT < 1500 ? logoTaps + 1 : 1; logoT = now;
      if (logoTaps >= 5) { logoTaps = 0; A.debugOn = !A.debugOn; J.store.set('debug', A.debugOn); J.toast(A.debugOn ? 'Modo prueba activado' : 'Modo prueba desactivado'); render(); }
    } else if (a === 'create') {
      if (!readName()) return;
      if (!J.netAvailable()) { A.err = 'No se pudo cargar la conexión. Revisá que tengas internet y recargá.'; return render(); }
      startHost(J.newCode());
    } else if (a === 'join' || a === 'join-inv') {
      if (!readName()) return;
      const code = a === 'join-inv' ? invited() : (J.$('#cd').value || '').toUpperCase();
      if (!/^[A-Z]{4}$/.test(code)) { A.err = 'El código tiene 4 letras.'; return render(); }
      startClient(code);
    } else if (a === 'cancel') {
      stopAll(); render();
    } else if (a === 'leave') {
      if (A.role === 'host') { if (!confirm('¿Cerrar la sala? Se desconecta a todos.')) return; A.host.close(); }
      else if (A.role === 'client') A.send({ t: 'hub', a: 'leave' });
      stopAll(); render();
    } else if (a === 'copy') {
      const link = inviteLink(A.code);
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => J.toast('Link copiado'), () => J.toast(link, 5000));
    } else if (a === 'kick') {
      const v = curView(); const p = v && v.room.players.find((x) => x.id === b.dataset.id);
      if (p && confirm(`¿Sacar a ${p.name} de la sala?`)) A.send({ t: 'hub', a: 'kick', id: p.id });
    } else if (a === 'start') {
      A.send({ t: 'hub', a: 'start', game: b.dataset.game });
    } else if (a === 'abort') {
      if (confirm('¿Terminar el juego ahora? No se reparten puntos de la noche.')) A.send({ t: 'hub', a: 'end' });
    } else if (a === 'mute') {
      J.fx.setMuted(!J.fx.muted); render();
    } else if (a === 'debug-start') {
      if (!A.name) { const el = J.$('#nm'); A.name = J.cleanName(el && el.value) || 'Vos'; }
      startDebug(Number(J.$('#dbgn').value) || 5);
    } else if (a === 'debug-off') {
      A.debugOn = false; J.store.set('debug', false); render();
    } else if (a === 'install' && A.installEvt) {
      A.installEvt.prompt(); A.installEvt = null; render();
    }
  });

  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dbg]'); if (!b) return;
    A.sel = b.dataset.dbg; J.overlay.hide(); render();
    window.scrollTo({ top: 0 });
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); A.installEvt = e; if (A.screen === 'home') render(); });
  // Al volver a la app, que el jugador reconecte enseguida.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && A.role === 'client' && A.net && A.status !== 'online') A.net.dial();
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  boot();
})(window.J);
