/* =====================================================================
   main.js · Menú, portada, catálogo de señas y ventana de cada seña
   ===================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const guarda = { lee(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* navegador sin guardado */ } } };
  window.Util = { $, $$, guarda, baraja(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } };

  /* ---------- Curso de la Universidad Católica Boliviana (YouTube) ----------
     Solo se incrusta o se enlaza: los videos son de sus autores. */
  const LISTA = 'https://www.youtube.com/playlist?list=PLJvUOTVHo3SgX1otvhKpVhGH4g_53W7h5';
  const UCB = { 1: ['Alfabeto dactilológico', 'zjswxA0GsIw'], 2: ['Números', 'LAkk8J0Ieac'], 3: ['Normas de cortesía'], 4: ['Miembros de la familia', 'U05LZ5z3ylQ'], 11: ['Nombres de los colores', 'RVhM1UHLorY'], 12: ['Días de la semana'], 17: ['Antónimos'] };
  window.CursoUCB = { LISTA, UCB };

  /* ---------- Menú ---------- */
  const bm = $('.abre-menu'), menu = $('.menu');
  if (bm) bm.addEventListener('click', () => { const a = menu.classList.toggle('abierto'); bm.setAttribute('aria-expanded', a); bm.textContent = a ? 'Cerrar' : 'Menú'; });

  /* ---------- Animaciones sueltas: <canvas data-sena="saludos:Hola"> ---------- */
  if (window.Senas) $$('canvas[data-sena]').forEach(c => { const s = Senas.buscar(c.dataset.sena); if (s) new Senas.Escena(c, { zoom: +(c.dataset.zoom || 1), giro: +(c.dataset.giro || 0) }).poner(s); });
  $$('[data-braille]').forEach(e => { e.innerHTML = [...e.dataset.braille].map(l => Braille.celda(Braille.LETRAS[l])).join(''); });

  /* ---------- Portada y deletreador ---------- */
  $$('[data-deletreador]').forEach(caja => {
    const form = $('form', caja), campo = $('input', caja), tira = $('.tira', caja), esc = new Senas.Escena($('canvas', caja), { zoom: .98 });
    function ir(texto) {
      const letras = Senas.partir(texto); if (!letras.length) { tira.textContent = 'Escribe al menos una letra.'; return; }
      tira.innerHTML = letras.map(s => { const p = /\d/.test(s.label) ? [...s.label].map(d => Braille.celda(Braille.LETRAS[Braille.DIGITO[d]])).join('') : [...s.label.toLowerCase()].map(l => Braille.celda(Braille.LETRAS[l])).join(' '); return '<div class="letra">' + s.label + '<span class="en-braille">' + p + '</span></div>'; }).join('');
      const ds = $$('.letra', tira);
      esc.deletrear(texto, i => ds.forEach((d, j) => d.classList.toggle('ahora', i === j)));
    }
    form.addEventListener('submit', e => { e.preventDefault(); ir(campo.value); });
    ir(campo.value);
  });

  /* ---------- Ventana de una seña ---------- */
  let ventana, escena, lista = [], pos = 0;
  const aprendidas = () => new Set(guarda.lee('manos_aprendidas', []));
  function crearVentana() {
    ventana = document.createElement('dialog'); ventana.className = 'ventana'; ventana.setAttribute('aria-labelledby', 'v-nombre');
    ventana.innerHTML = `<button class="cerrar" type="button" aria-label="Cerrar">✕</button><div class="ventana-in">
      <div class="escenario"><canvas></canvas></div>
      <div class="datos"><h2 id="v-nombre"></h2><p id="v-texto"></p><p class="nota" id="v-rev" hidden>Esta seña todavía tiene dudas: compárala con la lección en video.</p>
      <div class="mandos"><button class="mando" type="button" id="v-play"></button>
        <button class="mando vel" type="button" data-v=".4">Lento</button><button class="mando vel" type="button" data-v="1">Normal</button></div>
      <div class="mandos"><button class="mando" type="button" id="v-zurdo">Mano izquierda</button><button class="mando" type="button" id="v-frente">Ver de frente</button></div>
      <p class="nota">Arrastra la animación para girarla y verla de lado.</p>
      <button class="boton claro" type="button" id="v-ok"></button>
      <div class="vecinas"><button class="mando" type="button" id="v-ant">Anterior</button><button class="mando" type="button" id="v-sig">Siguiente</button></div></div></div>`;
    document.body.append(ventana);
    escena = new Senas.Escena($('canvas', ventana), {});
    const cerrar = () => ventana.close();
    $('.cerrar', ventana).onclick = cerrar;
    ventana.addEventListener('click', e => { if (e.target === ventana) cerrar(); });
    ventana.addEventListener('close', () => { escena.andar(false); document.dispatchEvent(new Event('aprendidas')); });
    ventana.addEventListener('keydown', e => { if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); });
    $('#v-ant').onclick = () => mover(-1); $('#v-sig').onclick = () => mover(1);
    $('#v-play').onclick = () => { escena.andar(); botones(); };
    $$('.vel', ventana).forEach(b => b.onclick = () => { escena.op.vel = +b.dataset.v; escena.andar(true); botones(); });
    $('#v-zurdo').onclick = () => { Senas.cambiarZurdo(!Senas.zurdo()); botones(); };
    $('#v-frente').onclick = () => { escena.op.giro = escena.op.sube = 0; escena.pintar(); };
    $('#v-ok').onclick = () => { const a = aprendidas(), id = lista[pos].id; a.has(id) ? a.delete(id) : a.add(id); guarda.pon('manos_aprendidas', [...a]); botones(); };
    const z = $('.escenario', ventana); let x0 = null, y0, g0, s0;
    z.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; g0 = escena.op.giro; s0 = escena.op.sube; z.setPointerCapture(e.pointerId); });
    z.addEventListener('pointermove', e => { if (x0 === null) return; escena.op.giro = Math.max(-80, Math.min(80, g0 + (e.clientX - x0) * .4 * (Senas.zurdo() ? -1 : 1))); escena.op.sube = Math.max(-25, Math.min(35, s0 + (e.clientY - y0) * .2)); escena.pintar(); });
    ['pointerup', 'pointercancel'].forEach(t => z.addEventListener(t, () => { x0 = null; }));
  }
  function botones() {
    const s = lista[pos], quieta = !escena.L.dur;
    $('#v-play').textContent = quieta ? 'Letra sin movimiento' : escena.anda ? 'Pausar' : 'Reproducir'; $('#v-play').disabled = quieta;
    $$('.vel', ventana).forEach(b => { b.hidden = quieta; b.setAttribute('aria-pressed', escena.op.vel === +b.dataset.v); });
    $('#v-zurdo').setAttribute('aria-pressed', Senas.zurdo());
    $('#v-ok').textContent = aprendidas().has(s.id) ? 'Ya la sé (quitar marca)' : 'Marcar como aprendida';
    $('#v-ant').disabled = pos === 0; $('#v-sig').disabled = pos === lista.length - 1;
  }
  function mostrar() { const s = lista[pos]; $('#v-nombre').textContent = s.label; $('#v-texto').textContent = s.texto; $('#v-rev').hidden = !s.rev; escena.op.giro = escena.op.sube = 0; escena.medir(); escena.poner(s); botones(); }
  function mover(d) { if (lista[pos + d]) { pos += d; mostrar(); } }
  function abrir(l, i) { if (!ventana) crearVentana(); lista = l; pos = i; ventana.showModal(); escena.visible = true; mostrar(); ventana.scrollTop = 0; }

  /* ---------- Catálogo (aprendizaje.html) ---------- */
  const cat = $('#catalogo');
  if (cat) {
    const filtro = $('#grupos'), busca = $('#busca'), lecc = $('#leccion'), titulo = $('#titulo-cat');
    const NIV = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' };
    let actual = 'alfabeto', escenas = [];
    filtro.innerHTML = Object.keys(NIV).map(n => '<div class="grupo" role="group" aria-label="Nivel ' + NIV[n].toLowerCase() + '"><span>' + NIV[n] + '</span>' + Object.keys(CATEGORIAS).filter(c => CATEGORIAS[c].nivel === n && c !== 'numerosEspeciales').map(c => '<button class="pestana" type="button" data-cat="' + c + '">' + CATEGORIAS[c].nombre + '</button>').join('') + '</div>').join('');
    const limpia = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    function pinta() {
      const q = limpia(busca.value.trim()), l = q ? Senas.todas().filter(s => limpia(s.label).includes(q)) : actual === 'numeros' ? LSB.numeros.concat(LSB.numerosEspeciales) : LSB[actual], ok = aprendidas();
      escenas.forEach(e => e.quitar()); escenas = [];
      $$('.pestana', filtro).forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.cat === actual));
      titulo.textContent = q ? (l.length ? 'Resultados de «' + busca.value.trim() + '»' : 'No encontramos «' + busca.value.trim() + '»') : CATEGORIAS[actual].nombre;
      cat.className = 'rejilla' + (!q && (actual === 'alfabeto' || actual === 'numeros') ? ' chica' : '');
      cat.innerHTML = l.map(s => '<button class="ficha" type="button"><span class="escenario"><canvas></canvas></span><span class="nombre"><span>' + (s.tono ? '<i class="muestra" style="background:' + s.tono + '"></i>' : '') + s.label + '</span>' + (ok.has(s.id) ? '<span class="hecho">Ya la sé</span>' : '') + '</span></button>').join('');
      $$('.ficha', cat).forEach((f, i) => { const c = $('canvas', f); escenas.push(new Senas.Escena(c, {}).poner(l[i])); c.setAttribute('aria-hidden', 'true'); f.onclick = () => abrir(l, i); });
      if (q && !l.length) cat.innerHTML = '<p>Prueba con otra palabra o deletréala con la mano en la portada.</p>';
      const total = Senas.todas().length; $('#cuantas').textContent = ok.size + ' de ' + total + ' aprendidas'; $('#barra-avance').max = total; $('#barra-avance').value = ok.size;
      pintaLeccion(q ? null : actual);
    }
    function pintaLeccion(c) {
      lecc.hidden = !c; if (!c) return;
      const n = CATEGORIAS[c].ucb, [nom, id] = UCB[n];
      lecc.innerHTML = '<div><h3>Míralo con una persona real</h3><p>Lección ' + n + ', «' + nom + '», del curso de la Universidad Católica Boliviana en YouTube.</p></div>' + (id ? '<button class="boton claro" type="button">Ver la lección aquí</button>' : '<a class="boton claro" href="' + LISTA + '" target="_blank" rel="noopener">Abrir la lista en YouTube</a>');
      const b = $('button', lecc);
      if (b) b.onclick = () => { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0'; f.title = 'Lección ' + n + ': ' + nom; f.allow = 'encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true; lecc.append(f); const a = document.createElement('a'); a.href = 'https://www.youtube.com/watch?v=' + id; a.target = '_blank'; a.rel = 'noopener'; a.className = 'boton claro'; a.textContent = 'Abrir en YouTube'; b.replaceWith(a); };
    }
    filtro.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; actual = b.dataset.cat; busca.value = ''; history.replaceState(null, '', '#' + actual); pinta(); const y = $('.filtros').getBoundingClientRect().top; if (y < 75) $('#ancla').scrollIntoView(); });
    let t; busca.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pinta, 180); });
    document.addEventListener('aprendidas', pinta);
    const deHash = () => { let h = location.hash.slice(1); h = { basico: 'alfabeto', intermedio: 'dias', avanzado: 'frases' }[h] || h; if (CATEGORIAS[h]) { actual = h; return true; } };
    addEventListener('hashchange', () => { if (deHash()) pinta(); });
    deHash(); pinta();
  }

  /* ---------- Lámina para imprimir ---------- */
  const lam = $('#lamina');
  if (lam) LSB.alfabeto.concat(LSB.numeros).forEach(s => {
    const d = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 360; d.append(c);
    const L = Senas.compilar(s); Motor.dibujar(c, Senas.estado(L, s.label === 'J' || s.label === 'Z' ? 0 : L.foto), { modo: 'mano' }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', s.texto);
    const p = document.createElement('p'); p.style.margin = '4px 0 2px';
    p.innerHTML = '<b>' + s.label + '</b>' + (/\d/.test(s.label) ? Braille.celda(Braille.NUMERO) + [...s.label].map(x => Braille.celda(Braille.LETRAS[Braille.DIGITO[x]])).join('') : [...s.label.toLowerCase()].map(x => Braille.celda(Braille.LETRAS[x])).join(''));
    d.append(p); lam.append(d);
  });
})();
