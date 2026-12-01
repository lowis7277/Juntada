'use strict';
// El Pescador: uno pesca, todos mienten menos el pez rojo.
(function (J) {
  const CATS = { g: 'Cultura general', d: 'Dato curioso', v: 'Gaming e internet' };
  const LAPS = 2;
  const Q = {}; const QIDS = [];
  for (const [c, q, a] of J.PESC_PREGUNTAS || []) { const id = J.hash(q); if (Q[id]) continue; Q[id] = { c, q, a }; QIDS.push(id); }
  J.PESC_COUNT = QIDS.length;

  // ---------- mazo: no repetir preguntas entre partidas (se guarda en el celu del anfitrión) ----------
  function newDeck(debug) {
    let used = debug ? [] : J.store.get('pesc.used', []);
    if (!Array.isArray(used)) used = [];
    let pool = QIDS.filter((id) => !used.includes(id));
    if (pool.length < 24) { J.store.set('pesc.used', []); pool = QIDS.slice(); }
    return J.shuffle(pool);
  }
  function markUsed(id, debug) {
    if (debug) return;
    const used = J.store.get('pesc.used', []);
    if (Array.isArray(used) && !used.includes(id)) { used.push(id); J.store.set('pesc.used', used); }
  }

  // ---------- reglas (corren en el anfitrión) ----------
  function create(ids, opts) {
    const st = { players: ids.slice(), order: J.shuffle(ids), ti: 0, turns: ids.length * LAPS, scores: {}, deck: newDeck(opts.debug), di: 0, debug: !!opts.debug, ev: { n: 0 }, r: null, done: false };
    ids.forEach((id) => { st.scores[id] = 0; });
    newRound(st);
    return st;
  }
  function bump(st, type, extra) { st.ev = { n: st.ev.n + 1, type, ...(extra || {}) }; }
  function newRound(st) {
    const pesc = st.order[st.ti % st.order.length];
    const fish = st.players.filter((id) => id !== pesc);
    const q = st.deck[st.di++ % st.deck.length];
    markUsed(q, st.debug);
    st.r = { pesc, q, red: J.pick(fish), speak: J.shuffle(fish), caught: [], pot: 0, phase: 'play', result: null };
    bump(st, 'round');
  }
  function endRound(st, type) {
    const r = st.r; const d = {};
    const survivors = r.speak.filter((id) => id !== r.red && !r.caught.includes(id));
    if (type === 'red') { d[r.red] = 1; survivors.forEach((id) => { d[id] = 1; }); }
    if (type === 'stop') { if (r.pot) d[r.pesc] = r.pot; survivors.forEach((id) => { d[id] = 1; }); }
    if (type === 'all' && r.pot) d[r.pesc] = r.pot;
    for (const id in d) st.scores[id] = (st.scores[id] || 0) + d[id];
    r.result = { type, d }; r.phase = 'reveal';
  }
  function act(st, pid, a, ctx) {
    if (st.done || a.ti !== st.ti) return false; // a.ti evita dobles toques de una ronda vieja
    const r = st.r;
    if (r.phase === 'play') {
      if (a.t === 'catch' && pid === r.pesc) {
        const x = a.x;
        if (!r.speak.includes(x) || r.caught.includes(x)) return false;
        r.caught.push(x);
        if (x === r.red) { endRound(st, 'red'); bump(st, 'catch', { x, color: 'red', end: true }); return true; }
        r.pot++;
        const left = r.speak.filter((id) => !r.caught.includes(id));
        if (left.length === 1 && left[0] === r.red) { endRound(st, 'all'); bump(st, 'catch', { x, color: 'blue', end: true }); }
        else bump(st, 'catch', { x, color: 'blue' });
        return true;
      }
      if (a.t === 'stop' && pid === r.pesc) { endRound(st, 'stop'); bump(st, 'stop'); return true; }
      if (a.t === 'skip' && ctx.isHost) { r.result = { type: 'skip', d: {} }; r.phase = 'reveal'; bump(st, 'skip'); return true; }
      return false;
    }
    if (r.phase === 'reveal' && a.t === 'next' && (pid === r.pesc || ctx.isHost)) {
      st.ti++;
      if (st.ti >= st.turns) { st.done = true; bump(st, 'done'); } else newRound(st);
      return true;
    }
    return false;
  }
  function results(st) {
    return st.players.map((id) => ({ id, score: st.scores[id] || 0 })).sort((a, b) => b.score - a.score);
  }
  // Cada jugador recibe solo lo que puede ver: el pescador nunca recibe la respuesta ni quién es el rojo.
  function view(st, pid) {
    const r = st.r; const q = Q[r.q] || { c: 'g', q: '¿?', a: '¿?' };
    const v = { ti: st.ti, turns: st.turns, pesc: r.pesc, speak: r.speak, caught: r.caught, pot: r.pot, phase: r.phase, scores: st.scores, players: st.players, ev: st.ev, cat: CATS[q.c] || '', question: q.q, done: st.done };
    if (pid !== r.pesc) { v.color = pid === r.red ? 'red' : 'blue'; v.answer = q.a; }
    if (r.phase === 'reveal') { v.answer = q.a; v.red = r.red; v.result = r.result; }
    if (st.done) v.final = results(st);
    return v;
  }

  // ---------- pantallas (corren en cada celu) ----------
  const esc = J.esc;
  const top = (v, api) => `<div class="g-top"><span class="pill">Ronda ${Math.min(v.ti + 1, v.turns)} de ${v.turns}</span>
<span class="pesc-tag">${J.art.hook(24)} Pesca <b>${v.pesc === api.me ? 'vos' : esc(api.name(v.pesc))}</b></span></div>`;

  const card = (v, withAnswer, pop) => `<article class="qcard ${pop ? 'pop' : ''}"><span class="cat">${esc(v.cat)}</span><p class="q">${esc(v.question)}</p>
${withAnswer ? `<div class="ans"><span>Respuesta correcta</span><b>${esc(v.answer)}</b></div>` : ''}</article>`;

  const pot = (v) => `<div class="pot"><span>Botín</span><span class="pf">${v.pot ? Array.from({ length: v.pot }, () => J.art.fish('blue', 30)).join('') : '<span class="zero">Vacío por ahora</span>'}</span><b>${v.pot}</b></div>`;

  const speak = (v, api) => `<h3 class="sec">Responden en este orden</h3><ol class="speak">${v.speak.map((id, i) =>
    `<li class="${id === api.me ? 'me' : ''} ${v.caught.includes(id) ? 'caught' : ''}"><span class="n">${i + 1}</span>${id === api.me ? 'Vos' : esc(api.name(id))}</li>`).join('')}</ol>`;

  const hostSkip = (v, api) => (api.isHost && v.pesc !== api.me
    ? '<div class="actions"><button class="btn ghost small" data-g="skip">Saltear esta ronda</button><p class="small">Por si el pescador se quedó sin conexión.</p></div>' : '');

  function render(root, v, api) {
    const L = api.local;
    if (L.ti !== v.ti) { L.ti = v.ti; L.sel = null; L.qOpen = false; L.popped = false; L.arm = false; }
    if (v.done) renderFinal(root, v, api);
    else if (v.phase === 'reveal') renderReveal(root, v, api);
    else if (v.pesc === api.me) renderPescador(root, v, api);
    else renderFish(root, v, api);
    root.onclick = (e) => onClick(e, v, api);
  }

  function renderPescador(root, v, api) {
    const L = api.local;
    const left = v.speak.filter((id) => !v.caught.includes(id));
    const sel = L.sel && left.includes(L.sel) ? L.sel : null;
    const pop = L.qOpen && !L.popped; if (pop) L.popped = true;
    root.innerHTML = top(v, api) + `
<div class="role-line">${J.art.hook(40)}<p><b>Sos el pescador.</b> ${L.qOpen ? 'Leé la pregunta en voz alta y escuchá a cada pez en orden.' : 'Primero, sacá la pregunta del agua.'}</p></div>
${L.qOpen ? card(v, false, pop) : `<button class="holdbtn" id="qhold"><span class="ring"></span>${J.bubbleField(9, 'mini')}${J.art.hook(46)}<span class="hb-t">Mantené apretado<br>para sacar la pregunta</span></button>`}
${pot(v)}
<h3 class="sec">¿A quién pescás?</h3>
<div class="school">${v.speak.map((id, i) => {
  const c = v.caught.includes(id);
  return `<button class="fishb ${c ? 'caught' : ''} ${sel === id ? 'sel' : ''}" data-g="sel" data-x="${esc(id)}" ${c || !L.qOpen ? 'disabled' : ''} aria-pressed="${sel === id}">
<span class="num">${i + 1}</span>${J.art.fish(c ? 'blue' : 'gray', 74)}<span class="nm">${esc(api.name(id))}</span><span class="st">${c ? 'Era azul' : sel === id ? 'Elegido' : 'En el agua'}</span></button>`;
}).join('')}</div>
<div class="actions">
<button class="btn red" data-g="catch" ${sel ? '' : 'disabled'}>${sel ? `Pescar a ${esc(api.name(sel))}` : 'Tocá un pez para elegirlo'}</button>
<button class="btn gold ${L.arm ? 'armed' : ''}" data-g="stop" ${L.qOpen ? '' : 'disabled'}>${L.arm ? 'Tocá de nuevo para plantarte' : v.pot ? `Plantarme y guardar ${v.pot}` : 'Plantarme con 0'}</button>
<p class="small">Si te plantás, cada azul que sigue en el agua suma 1.</p>
</div>`;
    J.hold(J.$('#qhold', root), {
      show: () => J.overlay.show(`${card(v, false)}<p class="ov-hint">Soltá cuando la tengas</p>`),
      hide: () => { J.overlay.hide(); if (L.qOpen) api.rerender(); },
      onLong: () => { L.qOpen = true; J.fx.play('bubble'); J.fx.vib(15); },
    });
  }

  function secret(v) {
    const red = v.color === 'red';
    return `<div class="${red ? 'is-red' : 'is-blue'}">
<div class="ov-fish">${J.art.fish(red ? 'red' : 'blue', 180)}</div>
<p class="eyebrow">${red ? 'Sos el' : 'Sos un'}</p>
<h2 class="secret-t">${red ? 'Pez rojo' : 'Pez azul'}</h2>
<p class="secret-d">${red ? 'Decí la respuesta correcta.' : 'Mentí: inventá una respuesta falsa pero creíble.'}</p>
<div class="ans-card"><span>Respuesta correcta</span><b>${esc(v.answer)}</b><p class="q">${esc(v.question)}</p></div>
<p class="ov-hint">Soltá para esconderlo</p></div>`;
  }

  function renderFish(root, v, api) {
    root.innerHTML = top(v, api) + `
${card(v, false)}
<button class="holdbtn" id="fhold"><span class="ring"></span>${J.bubbleField(9, 'mini')}${J.art.fish('gray', 64, 'hb-fish')}<span class="hb-t">Mantené apretado para ver<br>tu pez y la respuesta</span></button>
<p class="hint">Tapá la pantalla: que nadie vea de qué color sos.</p>
${speak(v, api)}
${pot(v)}
<h3 class="sec">El cardumen</h3>
<div class="school">${v.speak.map((id, i) => {
  const c = v.caught.includes(id);
  return `<div class="fishb ${c ? 'caught' : ''} ${id === api.me ? 'me' : ''}"><span class="num">${i + 1}</span>${J.art.fish(c ? 'blue' : 'gray', 64)}<span class="nm">${id === api.me ? 'Vos' : esc(api.name(id))}</span><span class="st">${c ? 'Pescado: era azul' : 'En el agua'}</span></div>`;
}).join('')}</div>
${hostSkip(v, api)}`;
    J.hold(J.$('#fhold', root), { show: () => J.overlay.show(secret(v)), hide: () => J.overlay.hide() });
  }

  function renderReveal(root, v, api) {
    const r = v.result; const isP = v.pesc === api.me;
    const pn = isP ? 'Vos' : esc(api.name(v.pesc));
    const kept = r.d[v.pesc] || 0;
    const B = {
      red: ['¡Pescó al pez rojo!', `${pn} ${isP ? 'perdés' : 'pierde'} el botín de la ronda.`, 'bad'],
      stop: [isP ? 'Te plantaste' : 'Se plantó', kept ? `${pn} ${isP ? 'guardás' : 'guarda'} ${kept} ${J.plural(kept, 'punto')}.` : 'Sin botín esta vez.', 'good'],
      all: ['¡Pescó a todos los azules!', `${pn} ${isP ? 'te llevás' : 'se lleva'} ${kept} ${J.plural(kept, 'punto')}.`, 'good'],
      skip: ['Ronda salteada', 'Nadie suma puntos.', ''],
    }[r.type];
    const why = (id) => (id === v.pesc ? 'botín del pescador' : id === v.red ? 'el rojo, pescado' : 'azul que siguió en el agua');
    const ds = Object.keys(r.d).map((id) => ({ id, n: r.d[id] })).sort((a, b) => b.n - a.n);
    const canNext = isP || api.isHost;
    const res = v.players.map((id) => ({ id, score: v.scores[id] || 0 })).sort((a, b) => b.score - a.score);
    root.innerHTML = top(v, api) + `
<div class="banner ${B[2]}">${r.type === 'red' ? J.art.fish('red', 62) : J.art.hook(46)}<div><h2>${B[0]}</h2><p>${B[1]}</p></div></div>
${card(v, true)}
<div class="redwas">${J.art.fish('red', 54)}<p>El pez rojo era <b>${v.red === api.me ? 'vos' : esc(api.name(v.red))}</b></p></div>
${ds.length ? `<h3 class="sec">Puntos de esta ronda</h3><ul class="deltas">${ds.map((x) => `<li><span class="plus">+${x.n}</span><b>${x.id === api.me ? 'Vos' : esc(api.name(x.id))}</b><span class="why">${why(x.id)}</span></li>`).join('')}</ul>` : ''}
<h3 class="sec">Tabla</h3>
<ul class="board">${res.map((x) => `<li><span class="nm">${x.id === api.me ? 'Vos' : esc(api.name(x.id))}</span><span class="sc">${x.score}</span></li>`).join('')}</ul>
<div class="actions">${canNext ? `<button class="btn" data-g="next">${v.ti + 1 >= v.turns ? 'Ver el resultado final' : 'Siguiente ronda'}</button>` : `<p class="wait">Esperando que ${esc(api.name(v.pesc))} pase de ronda…</p>`}</div>`;
  }

  function renderFinal(root, v, api) {
    const res = v.final; const ranks = J.ranks(res);
    const topScore = res[0] ? res[0].score : 0;
    const winners = res.filter((r) => r.score === topScore);
    const nm = (id) => (id === api.me ? 'Vos' : esc(api.name(id)));
    const night = api.night || {};
    root.innerHTML = `<div class="final"><div class="art">${J.art.lake({ redX: 120 })}</div>
<h2>${winners.length > 1 ? '¡Empate!' : winners[0].id === api.me ? '¡Ganaste!' : `¡Ganó ${esc(api.name(winners[0].id))}!`}</h2>
<p>${winners.length > 1 ? `${winners.map((w) => nm(w.id)).join(', ')} con ${topScore}. Desempaten en voz alta.` : `Con ${topScore} ${J.plural(topScore, 'punto')}.`}</p></div>
<ol class="rank">${res.map((r, i) => `<li class="${ranks[i] === 1 ? 'first' : ''}"><span class="pos">${ranks[i]}</span><span class="nm">${nm(r.id)}</span>${night[r.id] ? `<span class="nb">+${night[r.id]} noche</span>` : ''}<span class="sc">${r.score}</span></li>`).join('')}</ol>
<div class="actions">${api.isHost ? '<button class="btn" data-g="room">Volver a la sala</button>' : '<p class="wait">El anfitrión los lleva de vuelta a la sala.</p>'}</div>`;
  }

  function onClick(e, v, api) {
    const b = e.target.closest('[data-g]'); if (!b || b.disabled) return;
    const L = api.local; const g = b.dataset.g;
    if (g === 'sel') { L.sel = L.sel === b.dataset.x ? null : b.dataset.x; L.arm = false; J.fx.vib(10); api.rerender(); }
    else if (g === 'catch' && L.sel) { const x = L.sel; L.sel = null; api.send({ t: 'catch', x, ti: v.ti }); }
    else if (g === 'stop') {
      if (!L.arm) { L.arm = true; L.sel = null; clearTimeout(L.armT); L.armT = setTimeout(() => { L.arm = false; api.rerender(); }, 3000); api.rerender(); }
      else { L.arm = false; clearTimeout(L.armT); api.send({ t: 'stop', ti: v.ti }); }
    }
    else if (g === 'next') api.send({ t: 'next', ti: v.ti });
    else if (g === 'skip') { if (confirm('¿Saltear esta ronda? Nadie suma puntos.')) api.send({ t: 'skip', ti: v.ti }); }
    else if (g === 'room') api.backToRoom();
  }

  // Sonidos solo en el celu del pescador; vibraciones suaves para todos.
  function feedback(prev, v, api) {
    if (!v.ev || (prev.ev && prev.ev.n === v.ev.n)) return;
    const e = v.ev; const isP = v.pesc === api.me; const fx = J.fx;
    const reveal = () => fx.vib([20, 50, 20]);
    if (e.type === 'catch') {
      if (isP) { fx.play(e.color === 'red' ? 'red' : 'blue'); fx.vib(40); }
      if (e.x === api.me) fx.vib([90, 60, 90]);
      else if (e.end && !isP) reveal();
    } else if (e.type === 'stop') { if (isP) fx.play('coin'); reveal(); }
    else if (e.type === 'skip') reveal();
    else if (e.type === 'round') { fx.vib(30); if (isP) fx.play('bubble'); }
    else if (e.type === 'done') { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
  }

  J.registerGame({
    id: 'pescador',
    name: 'El Pescador',
    tagline: 'preguntas y mentiras',
    min: 4, max: 8, lateJoin: false,
    art: () => J.art.lake(),
    rulesHTML: `<ol>
<li>Cada ronda uno es el <b>pescador</b>: lee la pregunta en voz alta. Él no ve la respuesta.</li>
<li>Los demás son <b>peces</b> y ven la respuesta en secreto. Uno solo es el <b>pez rojo</b> y dice la verdad. Los <b>peces azules</b> inventan respuestas falsas pero creíbles.</li>
<li>Los peces responden en voz alta, en el orden que muestra la app.</li>
<li>El pescador pesca de a un pez. Cada azul pescado suma 1 al botín.</li>
<li>Puede plantarse cuando quiera y guardar el botín. Si pesca al rojo, pierde todo. Si pesca a todos los azules, se lo lleva.</li>
<li>Los peces también suman: cada azul que sigue en el agua al final de la ronda suma 1, y el rojo suma 1 si lo pescan.</li>
<li>Cada uno es pescador 2 veces. Gana quien tenga más puntos.</li>
</ol>`,
    create, act, view, results, render, feedback,
    isDone: (st) => st.done,
    debug: (st) => (st.r && !st.done ? { pescador: st.r.pesc, red: st.r.red } : null),
  });
})(window.J);
