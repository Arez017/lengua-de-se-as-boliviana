/* =====================================================================
   braille.js · Braille español de 6 puntos
   Tabla: Comisión Braille Española (ONCE), documento técnico B 2.
   La celda se numera así:   1 4
                             2 5
                             3 6
   ===================================================================== */
(function () {
  'use strict';
  const LETRAS = {
    a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245',
    k: '13', l: '123', m: '134', n: '1345', 'ñ': '12456', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345',
    u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356',
    'á': '12356', 'é': '2346', 'í': '34', 'ó': '346', 'ú': '23456', 'ü': '1256'
  };
  const SIGNOS = { '.': '3', ',': '2', ';': '23', ':': '25', '¿': '26', '?': '26', '¡': '235', '!': '235', '"': '236', '«': '236', '»': '236', '“': '236', '”': '236', '(': '126', ')': '345', '-': '36' };
  const MAYUS = '46', NUMERO = '3456', CORTE = '5';
  const DIGITO = { 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e', 6: 'f', 7: 'g', 8: 'h', 9: 'i', 0: 'j' };

  const unicode = p => String.fromCharCode(0x2800 + [...p].reduce((s, d) => s + (1 << (+d - 1)), 0));
  const celda = (p, extra) => '<span class="celda' + (extra ? ' ' + extra : '') + '" aria-hidden="true">' + [1, 2, 3, 4, 5, 6].map(n => '<i' + (p.includes(n) ? ' class="si"' : '') + '></i>').join('') + '</span>';

  /* Devuelve [{puntos, texto}] ; texto = lo que representa la celda */
  function traducir(txt) {
    const out = []; let num = false;
    const T = [...txt.normalize('NFC')];
    T.forEach((c, i) => {
      if (/\s/.test(c)) { out.push({ espacio: true, salto: c === '\n' }); num = false; return; }
      if (/\d/.test(c)) { if (!num) out.push({ puntos: NUMERO, texto: 'n.º' }); out.push({ puntos: LETRAS[DIGITO[c]], texto: c }); num = true; return; }
      if (num && (c === ',' || c === '.') && /\d/.test(T[i + 1] || '')) { out.push({ puntos: SIGNOS[c], texto: c }); return; }
      const m = c.toLowerCase();
      if (LETRAS[m]) {
        if (num && 'abcdefghij'.includes(m) && c === m) out.push({ puntos: CORTE, texto: 'corte' });
        num = false;
        if (c !== m) out.push({ puntos: MAYUS, texto: 'may.' });
        out.push({ puntos: LETRAS[m], texto: c }); return;
      }
      num = false;
      if (SIGNOS[c]) out.push({ puntos: SIGNOS[c], texto: c }); else out.push({ falta: c });
    });
    return out;
  }
  const aUnicode = l => l.map(o => o.espacio ? (o.salto ? '\n' : '\u2800') : o.puntos ? unicode(o.puntos) : o.falta).join('');

  /* Busca qué letra o signo corresponde a unos puntos */
  function leer(p) {
    const k = [...p].sort().join('');
    const l = Object.keys(LETRAS).find(x => LETRAS[x] === k); if (l) return { tipo: 'letra', v: l };
    if (k === MAYUS) return { tipo: 'mayus', v: 'signo de mayúscula' };
    if (k === NUMERO) return { tipo: 'numero', v: 'signo de número' };
    const s = { 3: '.', 2: ',', 23: ';', 25: ':', 26: '¿ ?', 235: '¡ !', 236: '« »', 126: '(', 345: ')', 36: '-', 5: 'corte de número' }[k];
    return s ? { tipo: 'signo', v: s } : null;
  }

  window.Braille = { LETRAS, SIGNOS, DIGITO, MAYUS, NUMERO, traducir, aUnicode, unicode, celda, leer };
})();
