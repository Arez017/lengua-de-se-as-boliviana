/* braille-pagina.js · Celda interactiva, alfabeto, traductor y teclado (braille.html) */
(function () {
  'use strict';
  const { $, $$ } = Util, B = Braille;
  const di = p => p.length === 1 ? 'punto ' + p : 'puntos ' + [...p].slice(0, -1).join(', ') + ' y ' + p.slice(-1);

  /* 1. Celda que se arma tocando los puntos */
  const pts = $('#celda-viva'), sale = $('#celda-dice');
  if (pts) {
    pts.innerHTML = [1, 2, 3, 4, 5, 6].map(n => '<button class="punto" type="button" aria-pressed="false" aria-label="Punto ' + n + '">' + n + '</button>').join('');
    const bs = $$('button', pts), leer = () => bs.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i + 1 : '').join('');
    const dice = () => {
      const p = leer(), r = B.leer(p);
      sale.innerHTML = !p ? '<strong>·</strong>Celda vacía: es el espacio entre palabras.' : r ? '<strong>' + (r.v.length > 3 ? B.unicode(p) : r.v) + '</strong>' + (r.tipo === 'letra' ? 'Letra ' + r.v : r.tipo === 'signo' ? 'Signo ' + r.v : 'Es el ' + r.v) + ', ' + di(p) + '.' : '<strong>?</strong>Esta combinación no es una letra del español. Prueba con otra.';
    };
    const pon = p => { bs.forEach((b, i) => b.setAttribute('aria-pressed', p.includes(i + 1))); dice(); };
    bs.forEach(b => b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); dice(); });
    $('#celda-borra').onclick = () => pon(''); $('#celda-azar').onclick = () => pon(Util.baraja(Object.values(B.LETRAS))[0]);
    pon('125');
  }

  /* 2. Alfabeto por series */
  const serie = (id, letras, nuevos) => { const u = $(id); if (u) u.innerHTML = [...letras].map(l => { const p = B.LETRAS[l]; return '<li>' + B.celda(p) + '<b>' + l + '</b><small><span class="solo-lector">puntos </span>' + [...p].join(' ') + '</small></li>'; }).join(''); };
  serie('#serie1', 'abcdefghij'); serie('#serie2', 'klmnopqrst'); serie('#serie3', 'uvxyz'); serie('#serie4', 'wñáéíóúü');
  const sg = $('#signos'); if (sg) sg.innerHTML = [['mayús.', B.MAYUS], ['número', B.NUMERO], ['.', '3'], [',', '2'], [';', '23'], [':', '25'], ['¿ ?', '26'], ['¡ !', '235'], ['« »', '236'], ['( )', '126', '345']].map(([n, p, q]) => '<li>' + B.celda(p) + (q ? ' ' + B.celda(q) : '') + '<b>' + n + '</b><small>' + [...p].join(' ') + (q ? ' / ' + [...q].join(' ') : '') + '</small></li>').join('');
  const nm = $('#numeros-b'); if (nm) nm.innerHTML = [...'1234567890'].map(n => '<li>' + B.celda(B.NUMERO) + ' ' + B.celda(B.LETRAS[B.DIGITO[n]]) + '<b>' + n + '</b><small>signo + ' + B.DIGITO[n] + '</small></li>').join('');

  /* 3. Traductor */
  const txt = $('#t-texto'), hoja = $('#t-hoja'), uni = $('#t-uni'), esp = $('#t-espejo'), falta = $('#t-falta');
  if (txt) {
    const pinta = () => {
      const l = B.traducir(txt.value); let h = '<span class="palabra">';
      l.forEach(o => { if (o.espacio) h += '</span><span class="palabra">'; else if (o.puntos) h += '<figure>' + B.celda(o.puntos) + '<figcaption>' + o.texto + '</figcaption></figure>'; });
      hoja.innerHTML = h + '</span>'; hoja.classList.toggle('espejo', esp.checked); uni.value = B.aUnicode(l.filter(o => !o.falta));
      const f = [...new Set(l.filter(o => o.falta).map(o => o.falta))]; falta.hidden = !f.length; falta.textContent = 'Todavía no traducimos: ' + f.join(' ');
    };
    txt.addEventListener('input', pinta); esp.addEventListener('change', pinta); pinta();
    $('#t-copia').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(uni.value); b.textContent = 'Braille copiado'; } catch (x) { uni.select(); b.textContent = 'Selecciona y copia'; } setTimeout(() => { b.textContent = 'Copiar braille'; }, 1800); };
  }

  /* 4. Teclado tipo Perkins: se aprietan varios puntos a la vez y al soltar sale la letra */
  const tk = $('#teclas'), esc = $('#escrito');
  if (tk) {
    const MAPA = { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 }; let act = new Set(), sum = new Set(), texto = '', may = false, num = false;
    const bot = {}; $$('.tecla', tk).forEach(b => { bot[b.dataset.p] = b; });
    const pinta = () => { esc.textContent = texto + '▏'; };
    function suelta() {
      const p = [...sum].sort().join(''); sum = new Set(); if (!p) return;
      const r = B.leer(p), av = $('#t-aviso');
      if (!r) { av.textContent = 'Los ' + di(p) + ' no forman una letra. Intenta otra vez.'; return; }
      if (r.tipo === 'mayus') { may = true; av.textContent = 'Mayúscula: ahora escribe la letra.'; return; }
      if (r.tipo === 'numero') { num = true; av.textContent = 'Número: ahora usa las letras de la a a la j.'; return; }
      let c = r.v; if (num) { const d = Object.keys(B.DIGITO).find(x => B.DIGITO[x] === c); if (d) c = d; else num = false; }
      if (may) { c = c.toUpperCase(); may = false; } if (r.tipo === 'signo') c = c[0] === '¿' ? '?' : c[0] === '¡' ? '!' : c[0] === '«' ? '"' : c.length > 3 ? '' : c;
      texto += c; av.textContent = 'Escribiste ' + c + ' (' + di(p) + ').'; pinta();
    }
    const baja = n => { act.add(n); sum.add(n); bot[n].classList.add('abajo'); };
    const sube = n => { if (!act.has(n)) return; act.delete(n); bot[n].classList.remove('abajo'); if (!act.size) suelta(); };
    const espacio = () => { texto += ' '; num = false; pinta(); }, borra = () => { texto = texto.slice(0, -1); pinta(); };
    tk.addEventListener('keydown', e => { const n = MAPA[e.key.toLowerCase()]; if (n) { e.preventDefault(); if (!e.repeat) baja(n); } else if (e.key === ' ' && !e.target.closest('[data-p]')) { e.preventDefault(); espacio(); } else if (e.key === ' ') { e.preventDefault(); espacio(); } else if (e.key === 'Backspace') { e.preventDefault(); borra(); } });
    tk.addEventListener('keyup', e => { const n = MAPA[e.key.toLowerCase()]; if (n) sube(n); });
    /* En pantalla táctil: se marcan los puntos uno por uno y «Escribir» los junta */
    Object.keys(bot).forEach(n => bot[n].addEventListener('click', e => { if (e.detail === 0) return; const k = +n; if (sum.has(k)) { sum.delete(k); bot[n].classList.remove('abajo'); } else { sum.add(k); bot[n].classList.add('abajo'); } }));
    $('#t-escribir').onclick = () => { $$('.tecla.abajo', tk).forEach(b => b.classList.remove('abajo')); suelta(); };
    $('#t-espacio').onclick = espacio; $('#t-borra').onclick = borra; tk.addEventListener('focusout', () => { act.clear(); });
    pinta();
  }
})();
