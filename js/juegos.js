/* juegos.js · Los siete juegos. Cada juego es una función que llena #juego. */
(function () {
  'use strict';
  const { $, $$, guarda, baraja } = Util, zona = $('#juego'); if (!zona) return;
  let limpiar = [];
  const alSalir = f => limpiar.push(f);
  const PALABRAS = ['HOLA', 'MANO', 'AMIGO', 'CASA', 'LUNA', 'PAN', 'LLAMA', 'NIÑO', 'QUINUA', 'CHOLA', 'CERRO', 'LIBRO', 'AGUA', 'SOL', 'PERRO', 'GATO', 'FELIZ', 'ZORRO', 'YUCA', 'PAPA', 'TREN', 'VIDA', 'JUGO', 'KIOSCO', 'EXAMEN', 'WAWA'];
  const mejor = (k, v, menos) => { const a = guarda.lee('manos_' + k, null); const g = a === null || (menos ? v < a : v > a); if (g) guarda.pon('manos_' + k, v); return g ? v : a; };
  const record = (k, u) => { const v = guarda.lee('manos_' + k, null); return v === null ? 'aún no' : v + (u || ''); };
  const tres = (s, pool) => { const de = baraja(pool.filter(x => x.label !== s.label && x.cat === s.cat)); return baraja([s, ...(de.length >= 3 ? de : baraja(pool.filter(x => x.label !== s.label))).slice(0, 3)]); };
  const cabeza = (t, d) => '<h2 id="titulo-juego" tabindex="-1">' + t + '</h2><p>' + d + '</p>';
  const fin = (t, d, otra) => { zona.innerHTML = '<h2 tabindex="-1">' + t + '</h2><p>' + d + '</p><div class="fila"><button class="boton" type="button">Jugar otra vez</button><a class="boton claro" href="aprendizaje.html">Repasar las señas</a></div>'; $('button', zona).onclick = otra; $('h2', zona).focus(); };
  const FIL = '<div class="fila" role="group" aria-label="Qué practicar"><button class="pestana" type="button" data-f="todo">Todo</button><button class="pestana" type="button" data-f="letras">Letras y números</button><button class="pestana" type="button" data-f="palabras">Palabras</button></div>';
  const pool = f => Senas.todas(f === 'letras' ? ['alfabeto', 'numeros'] : f === 'palabras' ? ['saludos', 'dias', 'colores', 'familia', 'expresiones'] : ['alfabeto', 'numeros', 'saludos', 'dias', 'colores', 'familia', 'expresiones']);

  /* ---- 1 y 2: preguntas con tres vidas ---- */
  function preguntas(alReves) {
    let f = 'todo', vidas, puntos, racha, sigue;
    const clave = alReves ? 'cual' : 'quees';
    function empezar() {
      vidas = 3; puntos = 0; racha = 0;
      zona.innerHTML = cabeza(alReves ? '¿Cuál es la seña?' : '¿Qué dice Illa?', alReves ? 'Lee la palabra y toca la animación correcta. Tienes tres vidas.' : 'Mira la seña y elige qué significa. Tienes tres vidas.') + FIL + '<div class="marcador"><span>Puntos <b id="p">0</b></span><span>Racha <b id="r">0</b></span><span>Vidas <b id="v">3</b></span><span>Tu récord <b>' + record(clave + f) + '</b></span></div><div id="m"></div><p class="fallo-ok" id="fb" role="status"></p>';
      $$('[data-f]', zona).forEach(b => { b.setAttribute('aria-pressed', b.dataset.f === f); b.onclick = () => { clearTimeout(sigue); f = b.dataset.f; empezar(); }; }); ronda();
    }
    let ultima;
    function ronda() {
      const P = pool(f); let s; do { s = P[Math.floor(Math.random() * P.length)]; } while (s === ultima); ultima = s;
      const op = tres(s, P), m = $('#m', zona); $('#fb').textContent = '';
      m.innerHTML = alReves ? '<p class="consigna">' + s.label + '</p><div class="opciones vistas">' + op.map((o, i) => '<button class="opcion" type="button" aria-label="Animación ' + (i + 1) + '"><canvas></canvas></button>').join('') + '</div>'
        : '<div class="mesa"><div class="escenario"><canvas></canvas></div><div class="opciones">' + op.map(o => '<button class="opcion" type="button">' + o.label + '</button>').join('') + '</div></div>';
      if (alReves) $$('canvas', m).forEach((c, i) => new Senas.Escena(c, {}).poner(op[i], '')); else new Senas.Escena($('canvas', m), {}).poner(s, 'Seña por adivinar. ' + s.texto);
      const bs = $$('.opcion', m);
      bs.forEach((b, i) => b.onclick = () => {
        bs.forEach((x, j) => { x.disabled = true; if (op[j] === s) x.classList.add('bien'); });
        const ok = op[i] === s, fb = $('#fb'); if (ok) { racha++; puntos += 10 + Math.min(racha - 1, 5) * 2; } else { b.classList.add('mal'); racha = 0; vidas--; }
        fb.className = 'fallo-ok ' + (ok ? 'bien' : 'mal'); fb.textContent = ok ? '¡Correcto!' : alReves ? 'Esa era «' + op[i].label + '».' : 'Era «' + s.label + '». ' + s.texto;
        $('#p').textContent = puntos; $('#r').textContent = racha; $('#v').textContent = vidas;
        sigue = setTimeout(() => { if (vidas) ronda(); else { const r = mejor(clave + f, puntos); fin('Terminaste con ' + puntos + ' puntos', r === puntos && puntos ? '¡Es tu mejor marca!' : 'Tu récord es ' + r + '.', empezar); } }, ok ? 1000 : 2600);
      });
    }
    alSalir(() => clearTimeout(sigue)); empezar();
  }

  /* ---- 3: memoria ---- */
  function memoria() {
    let n = 6, seg, mov, reloj, espera;
    function empezar() {
      clearInterval(reloj); clearTimeout(espera); seg = 0; mov = 0; let abierta = null, hechas = 0, bloqueo = false;
      const cs = baraja(baraja(pool('todo')).slice(0, n).flatMap(s => [{ s, t: 'v' }, { s, t: 'p' }]));
      zona.innerHTML = cabeza('Memoria', 'Encuentra cada seña y su palabra.') + '<div class="fila" role="group" aria-label="Dificultad">' + [6, 9, 12].map(x => '<button class="pestana" type="button" data-n="' + x + '" aria-pressed="' + (x === n) + '">' + x + ' pares</button>').join('') + '</div><div class="marcador"><span>Movimientos <b id="mv">0</b></span><span>Tiempo <b id="tp">0 s</b></span><span>Tu récord <b>' + record('memoria' + n, ' s') + '</b></span></div><div class="cartas">' + cs.map((c, i) => '<button class="carta" type="button" aria-label="Carta ' + (i + 1) + ' boca abajo">?</button>').join('') + '</div><p class="fallo-ok" role="status" id="fb"></p>';
      $$('[data-n]', zona).forEach(b => b.onclick = () => { n = +b.dataset.n; empezar(); });
      reloj = setInterval(() => { seg++; const t = $('#tp'); if (t) t.textContent = seg + ' s'; }, 1000);
      const bs = $$('.carta', zona);
      const tapa = i => { bs[i].className = 'carta'; bs[i].textContent = '?'; bs[i].setAttribute('aria-label', 'Carta ' + (i + 1) + ' boca abajo'); };
      bs.forEach((b, i) => b.onclick = () => {
        if (bloqueo || b.classList.contains('vista')) return;
        b.classList.add('vista'); if (cs[i].t === 'p') { b.textContent = cs[i].s.label; b.setAttribute('aria-label', 'Palabra: ' + cs[i].s.label); } else { b.innerHTML = '<canvas></canvas>'; new Senas.Escena($('canvas', b), {}).poner(cs[i].s, ''); b.setAttribute('aria-label', 'Seña: ' + cs[i].s.texto); }
        if (abierta === null) { abierta = i; return; }
        const j = abierta; abierta = null; $('#mv').textContent = ++mov;
        if (cs[j].s === cs[i].s) { b.classList.add('bien'); bs[j].classList.add('bien'); hechas++; $('#fb').className = 'fallo-ok bien'; $('#fb').textContent = '¡Par! ' + cs[i].s.label; if (hechas === n) { clearInterval(reloj); const r = mejor('memoria' + n, seg, true); espera = setTimeout(() => fin('¡Completaste la memoria!', mov + ' movimientos en ' + seg + ' segundos. Tu récord es ' + r + ' s.', empezar), 1200); } }
        else { bloqueo = true; b.classList.add('mal'); bs[j].classList.add('mal'); espera = setTimeout(() => { tapa(i); tapa(j); bloqueo = false; }, 1500); }
      });
    }
    alSalir(() => { clearInterval(reloj); clearTimeout(espera); }); empezar();
  }

  /* ---- 4: deletreo ---- */
  const limpia = t => t.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ0-9 ]/g, '').trim();
  function deletreo() {
    let puntos = 0, w, es, sigue, cola = [];
    zona.innerHTML = cabeza('¿Qué palabra deletrea la mano?', 'Mira letra por letra y escribe la palabra completa.') + '<div class="marcador"><span>Palabras <b id="p">0</b></span><span>Tu récord <b>' + record('deletreo') + '</b></span></div><div class="mesa"><div class="escenario"><canvas></canvas></div><form><label for="resp"><b>Tu respuesta</b></label><input class="campo" id="resp" autocomplete="off" autocapitalize="characters" spellcheck="false" style="margin:8px 0 14px"><div class="fila"><button class="boton">Comprobar</button><button class="boton claro" type="button" id="lento">Más lento</button><button class="boton claro" type="button" id="salta">Ver la respuesta</button></div><p class="fallo-ok" id="fb" role="status"></p></form></div>';
    es = new Senas.Escena($('canvas', zona), { vel: .8 });
    const nueva = () => { if (!cola.length) cola = baraja(PALABRAS); w = cola.pop(); $('#resp').value = ''; $('#fb').textContent = ''; es.op.vel = .8; es.deletrear(w); es.c.setAttribute('aria-label', 'La mano deletrea una palabra secreta'); };
    $('form', zona).onsubmit = e => { e.preventDefault(); const r = limpia($('#resp').value), fb = $('#fb'); if (!r) return; const ok = r === w; fb.className = 'fallo-ok ' + (ok ? 'bien' : 'mal'); fb.textContent = ok ? '¡Correcto! Era ' + w + '.' : 'Todavía no. Mira de nuevo la mano.'; if (ok) { puntos++; $('#p').textContent = puntos; mejor('deletreo', puntos); clearTimeout(sigue); sigue = setTimeout(nueva, 1300); } };
    $('#lento').onclick = () => { es.op.vel = Math.max(.35, es.op.vel - .2); es.ms = 0; es.andar(true); };
    $('#salta').onclick = () => { $('#fb').className = 'fallo-ok mal'; $('#fb').textContent = 'Era ' + w + '. Va otra.'; clearTimeout(sigue); sigue = setTimeout(nueva, 2000); };
    alSalir(() => clearTimeout(sigue)); nueva();
  }

  /* ---- 5: contrarreloj ---- */
  function contrarreloj() {
    let reloj, sigue;
    function inicio() { zona.innerHTML = cabeza('Contrarreloj', 'Sesenta segundos. Elige rápido: cada acierto suma y cada error quita tres segundos.') + '<div class="marcador"><span>Tu récord <b>' + record('contra') + '</b></span></div><button class="boton" type="button">Empezar</button>'; $('button', zona).onclick = juega; }
    function juega() {
      let queda = 60, pts = 0, ant = performance.now(), ult; const P = pool('todo');
      zona.innerHTML = '<h2>Contrarreloj</h2><div class="marcador"><span>Aciertos <b id="p">0</b></span><span>Quedan <b id="s">60 s</b></span></div><div class="reloj"><div id="b"></div></div><div class="mesa"><div class="escenario"><canvas></canvas></div><div class="opciones"></div></div>';
      const es = new Senas.Escena($('canvas', zona), { vel: 1.35 }), o = $('.opciones', zona);
      const ronda = () => { let s; do { s = P[Math.floor(Math.random() * P.length)]; } while (s === ult); ult = s; const op = tres(s, P); es.poner(s, 'Seña por adivinar. ' + s.texto); o.innerHTML = op.map(x => '<button class="opcion" type="button">' + x.label + '</button>').join(''); $$('button', o).forEach((b, i) => b.onclick = () => { const ok = op[i] === s; b.classList.add(ok ? 'bien' : 'mal'); if (ok) $('#p').textContent = ++pts; else { queda -= 3; $$('button', o)[op.indexOf(s)].classList.add('bien'); } $$('button', o).forEach(x => { x.disabled = true; }); sigue = setTimeout(ronda, ok ? 280 : 850); }); };
      clearInterval(reloj); reloj = setInterval(() => { const t = performance.now(); queda -= (t - ant) / 1000; ant = t; if (queda <= 0) { clearInterval(reloj); clearTimeout(sigue); const r = mejor('contra', pts); fin('¡Tiempo! ' + pts + (pts === 1 ? ' acierto' : ' aciertos'), 'Tu récord es ' + r + '.', inicio); return; } $('#s').textContent = Math.ceil(queda) + ' s'; $('#b').style.transform = 'scaleX(' + Math.max(0, queda / 60) + ')'; }, 100); ronda();
    }
    alSalir(() => { clearInterval(reloj); clearTimeout(sigue); }); inicio();
  }

  /* ---- 6: escribe en braille ---- */
  function braille() {
    let pts = 0, racha = 0, letra, sigue; const L = Object.keys(Braille.LETRAS);
    zona.innerHTML = cabeza('Arma la letra en braille', 'Toca los puntos que forman la letra y comprueba.') + '<div class="marcador"><span>Puntos <b id="p">0</b></span><span>Racha <b id="r">0</b></span><span>Tu récord <b>' + record('braille') + '</b></span></div><div class="taller"><div class="puntos">' + [1, 2, 3, 4, 5, 6].map(n => '<button class="punto" type="button" aria-label="Punto ' + n + '">' + n + '</button>').join('') + '</div><div class="resultado"><span>Escribe la letra</span><strong id="l"></strong><div class="fila" style="margin-top:18px"><button class="boton" type="button" id="ok">Comprobar</button><button class="boton claro" type="button" id="pista">Ver la respuesta</button></div><p class="fallo-ok" id="fb" role="status"></p></div></div>';
    const bs = $$('.punto', zona), fb = $('#fb'); let cerrado = false;
    const nueva = () => { cerrado = false; letra = L[Math.floor(Math.random() * (pts > 80 ? L.length : 27))]; $('#l').textContent = letra; fb.textContent = ''; bs.forEach(b => b.setAttribute('aria-pressed', false)); };
    bs.forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
    const lee = () => bs.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i + 1 : '').join('');
    $('#ok').onclick = () => { if (cerrado) return; const p = lee(), bien = p === Braille.LETRAS[letra], q = Braille.leer(p); fb.className = 'fallo-ok ' + (bien ? 'bien' : 'mal'); if (bien) { cerrado = true; racha++; pts += 10; mejor('braille', pts); fb.textContent = '¡Correcto!'; sigue = setTimeout(nueva, 1000); } else { racha = 0; fb.textContent = !p ? 'Toca al menos un punto.' : q && q.tipo === 'letra' ? 'Esa es la «' + q.v + '». Intenta otra vez.' : 'Todavía no. Intenta otra vez.'; } $('#p').textContent = pts; $('#r').textContent = racha; };
    $('#pista').onclick = () => { if (cerrado) return; cerrado = true; racha = 0; $('#r').textContent = 0; bs.forEach((b, i) => b.setAttribute('aria-pressed', Braille.LETRAS[letra].includes(i + 1))); fb.className = 'fallo-ok'; fb.textContent = 'La «' + letra + '» lleva los puntos ' + [...Braille.LETRAS[letra]].join(', ') + '.'; sigue = setTimeout(nueva, 2600); };
    alSalir(() => clearTimeout(sigue)); nueva();
  }

  /* ---- 7: cámara (detector de manos MediaPipe, se carga solo si se usa) ---- */
  function camara() {
    let flujo, manos, vivo = true, fase = 'nada', mov, vistos, total, ant, tim, pts = 0, s; const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/';
    zona.innerHTML = cabeza('Practica frente a la cámara', 'Imita la seña. El detector confirma que tu mano se ve y se mueve, pero no corrige si la seña está bien hecha: compárate tú con la animación. El video no se graba ni sale de tu equipo.') + '<div class="marcador"><span>Prácticas <b id="p">0</b></span></div><p class="consigna" id="n"></p><div class="camaras"><div class="escenario"><canvas id="ref"></canvas></div><div class="camara"><video playsinline muted></video><canvas id="lz"></canvas></div></div><p class="cuenta" id="ct" aria-hidden="true"></p><p class="fallo-ok" id="fb" role="status">Activa la cámara para empezar.</p><div class="fila"><button class="boton" type="button" id="on">Activar cámara</button><button class="boton claro" type="button" id="otra">Otra seña</button></div>';
    const es = new Senas.Escena($('#ref', zona), {}), v = $('video', zona), lz = $('#lz', zona), g = lz.getContext('2d'), fb = $('#fb'), ct = $('#ct');
    const nueva = () => { s = baraja(pool('todo'))[0]; $('#n').textContent = s.label; es.poner(s); };
    const LINEAS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
    function res(r) {
      lz.width = v.videoWidth; lz.height = v.videoHeight; if (fase === 'ya') total++;
      (r.multiHandLandmarks || []).forEach(m => { g.lineWidth = lz.width / 130; g.strokeStyle = '#ffc53d'; g.lineCap = 'round'; LINEAS.forEach(([a, b]) => { g.beginPath(); g.moveTo(m[a].x * lz.width, m[a].y * lz.height); g.lineTo(m[b].x * lz.width, m[b].y * lz.height); g.stroke(); }); });
      const m = (r.multiHandLandmarks || [])[0]; if (m && fase === 'ya') { vistos++; if (ant) mov += m.reduce((t, p, i) => t + Math.abs(p.x - ant[i].x) + Math.abs(p.y - ant[i].y), 0); ant = m; }
    }
    function ronda() {
      nueva(); let n = 3; fase = 'cuenta'; fb.className = 'fallo-ok'; fb.textContent = 'Mira la seña y prepárate.'; ct.textContent = n;
      clearInterval(tim); tim = setInterval(() => { n--; if (n > 0) { ct.textContent = n; return; } clearInterval(tim); fase = 'ya'; mov = vistos = total = 0; ant = null; let q = 5; ct.textContent = '¡Ahora!'; fb.textContent = 'Haz la seña de «' + s.label + '».';
        tim = setInterval(() => { q--; if (q > 0) return; clearInterval(tim); fase = 'fin'; ct.textContent = ''; const ok = !manos || (total && vistos / total > .4 && (s.mano || mov > .6)); fb.className = 'fallo-ok ' + (ok ? 'bien' : 'mal'); fb.textContent = ok ? '¡Bien practicado! Va la siguiente.' : 'No vimos bien tu mano. Acércate a la luz y pon la mano dentro del cuadro.'; if (ok) $('#p').textContent = ++pts; tim = setTimeout(ronda, 2400); }, 1000); }, 900);
    }
    $('#otra').onclick = () => flujo ? ronda() : nueva();
    $('#on').onclick = async e => {
      const b = e.currentTarget; if (flujo) { apaga(); b.textContent = 'Activar cámara'; fb.textContent = 'Cámara apagada.'; return; }
      if (!navigator.mediaDevices) { fb.className = 'fallo-ok mal'; fb.textContent = 'Este navegador no permite usar la cámara aquí. Abre la página con https o en localhost.'; return; }
      try { flujo = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false }); } catch (x) { fb.className = 'fallo-ok mal'; fb.textContent = 'No pudimos abrir la cámara. Revisa el permiso del navegador y que otra aplicación no la esté usando.'; return; }
      if (!vivo) { apaga(); return; } v.srcObject = flujo; await v.play(); b.textContent = 'Apagar cámara'; fb.textContent = 'Cargando el detector de manos…';
      try { await new Promise((ok, no) => { if (window.Hands) return ok(); const c = document.createElement('script'); c.src = CDN + 'hands.js'; c.crossOrigin = 'anonymous'; c.onload = ok; c.onerror = no; document.head.append(c); }); manos = new Hands({ locateFile: f => CDN + f }); manos.setOptions({ maxNumHands: 2, modelComplexity: 0, minDetectionConfidence: .6, minTrackingConfidence: .5 }); manos.onResults(res); (async function gira() { if (!flujo || !vivo) return; if (v.readyState >= 2) { try { await manos.send({ image: v }); } catch (x) { /* cuadro perdido */ } } requestAnimationFrame(gira); })(); }
      catch (x) { manos = null; fb.textContent = 'Sin conexión para el detector: puedes practicar mirándote en la cámara.'; }
      ronda();
    };
    function apaga() { clearInterval(tim); clearTimeout(tim); fase = 'nada'; ct.textContent = ''; if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; v.srcObject = null; }
    alSalir(() => { vivo = false; apaga(); }); nueva();
  }

  const J = { quees: () => preguntas(false), cual: () => preguntas(true), memoria, deletreo, contrarreloj, braille, camara };
  function abrir(n, mueve) { limpiar.forEach(f => f()); limpiar = []; $$('.elegir button').forEach(b => b.setAttribute('aria-pressed', b.dataset.juego === n)); zona.innerHTML = ''; J[n](); if (mueve) { history.replaceState(null, '', '#' + n); zona.scrollIntoView({ block: 'start' }); } }
  $$('.elegir button').forEach(b => b.onclick = () => abrir(b.dataset.juego, true));
  const h = location.hash.slice(1); abrir(J[h] ? h : 'quees', false);
})();
