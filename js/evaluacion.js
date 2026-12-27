/* evaluacion.js · Diez preguntas por prueba. Los resultados quedan solo en este navegador. */
(function () {
  'use strict';
  const { $, $$, guarda, baraja } = Util, z = $('#prueba'); if (!z) return;
  const K = 'lsb_eval_stats', N = 10;
  const MODOS = {
    basicas: ['Señas básicas', 'Alfabeto, números y saludos', ['alfabeto', 'numeros', 'saludos']],
    vocabulario: ['Vocabulario', 'Días, colores y familia', ['dias', 'colores', 'familia']],
    frases: ['Frases y expresiones', 'Frases completas y emociones', ['frases', 'expresiones']],
    completa: ['Todas las señas', 'Una mezcla de todo el catálogo', ['alfabeto', 'numeros', 'saludos', 'dias', 'colores', 'familia', 'frases', 'expresiones']],
    braille: ['Braille', 'Lee la celda y elige la letra', null]
  };
  const datos = () => { const d = guarda.lee(K, {}) || {}; return { attempts: d.attempts || [], bestByMode: d.bestByMode || {} }; };

  function inicio() {
    const d = datos(), a = d.attempts;
    z.innerHTML = '<ul class="elegir">' + Object.keys(MODOS).map(m => '<li><button type="button" data-m="' + m + '"><b>' + MODOS[m][0] + '</b>' + MODOS[m][1] + '.' + (d.bestByMode[m] !== undefined ? '<br>Tu mejor nota: ' + d.bestByMode[m] + ' de ' + N : '') + '</button></li>').join('') + '</ul>' +
      '<div class="bloque"><h2>Tu historial</h2>' + (a.length ? '<ul class="enlaces">' + a.slice(0, 10).map(x => '<li><b>' + x.score + ' de ' + x.total + '</b> en ' + (MODOS[x.mode] || [x.mode])[0].toLowerCase() + ', ' + new Date(x.date).toLocaleDateString('es-BO', { day: 'numeric', month: 'long', year: 'numeric' }) + '</li>').join('') + '</ul><button class="boton claro" type="button" id="borra">Borrar historial</button>' : '<p>Todavía no hiciste ninguna prueba. Elige una de arriba y aquí verás tus notas.</p>') + '</div>';
    $$('[data-m]', z).forEach(b => b.onclick = () => prueba(b.dataset.m));
    let seguro = false; const bo = $('#borra', z); if (bo) bo.onclick = () => { if (!seguro) { seguro = true; bo.textContent = 'Toca otra vez para borrar todo'; return; } guarda.pon(K, { attempts: [], bestByMode: {} }); inicio(); };
  }
  function preguntas(m) {
    if (m === 'braille') { const L = Object.keys(Braille.LETRAS).slice(0, 27); return baraja(L).slice(0, N).map(l => ({ v: l, l, op: baraja([l, ...baraja(L.filter(x => x !== l)).slice(0, 3)]) })); }
    const P = Senas.todas(MODOS[m][2]);
    return baraja(P).slice(0, N).map(s => { const c = baraja(P.filter(x => x !== s && x.cat === s.cat)); return { s, v: s.label, op: baraja([s, ...c.slice(0, 3)]).map(x => x.label) }; });
  }
  function prueba(m) {
    const q = preguntas(m), malas = []; let i = 0, bien = 0, es;
    z.innerHTML = '<div class="juego" style="margin-top:0"><h2 tabindex="-1">' + MODOS[m][0] + '</h2><div class="marcador"><span>Pregunta <b id="n"></b></span><span>Aciertos <b id="b">0</b></span></div><div class="mesa"><div class="escenario" id="ve"></div><div><p class="consigna" style="font-size:1.5rem">' + (m === 'braille' ? '¿Qué letra es?' : '¿Qué significa esta seña?') + '</p><div class="opciones"></div><p class="fallo-ok" id="fb" role="status"></p><div class="fila"><button class="boton" type="button" id="sig" disabled>Siguiente</button><button class="boton claro" type="button" id="sale">Salir de la prueba</button></div></div></div></div>';
    $('h2', z).focus(); $('#sale').onclick = inicio;
    if (m !== 'braille') { $('#ve').innerHTML = '<canvas></canvas>'; es = new Senas.Escena($('#ve canvas'), {}); }
    const ver = () => {
      const p = q[i]; $('#n').textContent = (i + 1) + ' de ' + q.length; $('#fb').textContent = ''; $('#sig').disabled = true; $('#sig').textContent = i === q.length - 1 ? 'Ver mi nota' : 'Siguiente';
      if (es) es.poner(p.s, 'Seña de la pregunta. ' + p.s.texto); else $('#ve').innerHTML = '<div style="aspect-ratio:1;display:grid;place-items:center;font-size:7rem" role="img" aria-label="Puntos ' + [...Braille.LETRAS[p.l]].join(', ') + '">' + Braille.celda(Braille.LETRAS[p.l]) + '</div>';
      const o = $('.opciones', z); o.innerHTML = p.op.map(x => '<button class="opcion" type="button">' + x + '</button>').join('');
      $$('button', o).forEach((b, j) => b.onclick = () => { const ok = p.op[j] === p.v; $$('button', o).forEach((x, k) => { x.disabled = true; if (p.op[k] === p.v) x.classList.add('bien'); }); if (ok) $('#b').textContent = ++bien; else { b.classList.add('mal'); malas.push(p); } const f = $('#fb'); f.className = 'fallo-ok ' + (ok ? 'bien' : 'mal'); f.textContent = ok ? '¡Correcto!' : 'La respuesta era «' + p.v + '».'; $('#sig').disabled = false; $('#sig').focus(); });
    };
    $('#sig').onclick = () => { if (++i < q.length) ver(); else nota(m, bien, q.length, malas); }; ver();
  }
  function nota(m, b, t, malas) {
    const d = datos(); d.attempts.unshift({ mode: m, score: b, total: t, date: new Date().toISOString() }); d.attempts = d.attempts.slice(0, 50); d.bestByMode[m] = Math.max(b, d.bestByMode[m] || 0); guarda.pon(K, d);
    z.innerHTML = '<div class="juego" style="margin-top:0"><h2 tabindex="-1">Sacaste ' + b + ' de ' + t + '</h2><p>' + (b >= 9 ? '¡Excelente! Dominas este tema.' : b >= 7 ? 'Muy bien. Un repaso corto y llegas a diez.' : b >= 5 ? 'Vas por buen camino. Repasa las que fallaste.' : 'Estás empezando. Repasa las que fallaste y vuelve a intentarlo.') + '</p>' + (malas.length ? '<h3>Para repasar</h3><div class="rejilla chica" style="margin:12px 0 28px">' + malas.map(p => '<div>' + (p.s ? '<div class="escenario"><canvas></canvas></div>' : '<div class="escenario" style="aspect-ratio:1;display:grid;place-items:center;font-size:4rem">' + Braille.celda(Braille.LETRAS[p.l]) + '</div>') + '<b>' + p.v + '</b></div>').join('') + '</div>' : '') + '<div class="fila"><button class="boton" type="button" id="otra">Intentar de nuevo</button><button class="boton claro" type="button" id="vuelve">Elegir otra prueba</button></div></div>';
    $$('canvas', z).forEach((c, i) => new Senas.Escena(c, {}).poner(malas[i].s)); $('#otra').onclick = () => prueba(m); $('#vuelve').onclick = inicio; $('h2', z).focus(); z.scrollIntoView({ block: 'start' });
  }
  inicio();
})();
