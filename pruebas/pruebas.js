/* Pruebas del proyecto. Se corren con:  node pruebas/pruebas.js  (no instala nada) */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const raiz = path.join(__dirname, '..');
const w = { performance, console, addEventListener() {}, matchMedia: () => ({ matches: false }), requestAnimationFrame() {} };
w.window = w; vm.createContext(w);
for (const f of ['braille', 'motor', 'poses', 'senas-data', 'reproductor']) vm.runInContext(fs.readFileSync(path.join(raiz, 'js', f + '.js'), 'utf8'), w, { filename: f + '.js' });
const { Braille: B, LSB, Senas, Motor, CATEGORIAS } = w;
let ok = 0, mal = 0;
function prueba(n, f) { try { f(); ok++; console.log('  bien  ' + n); } catch (e) { mal++; console.log('  MAL   ' + n + '\n        ' + e.message); } }
const pts = t => B.traducir(t).filter(o => o.puntos).map(o => o.puntos).join(' ');

/* ---- Braille ---- */
const ONCE = 'a1 b12 c14 d145 e15 f124 g1245 h125 i24 j245 k13 l123 m134 n1345 ñ12456 o135 p1234 q12345 r1235 s234 t2345 u136 v1236 w2456 x1346 y13456 z1356 á12356 é2346 í34 ó346 ú23456 ü1256'.split(' ');
prueba('las 33 letras coinciden con la tabla de la Comisión Braille Española', () => { assert.equal(ONCE.length, 33); ONCE.forEach(x => assert.equal(B.LETRAS[x[0]], x.slice(1), x[0])); });
prueba('ninguna letra repite puntos', () => assert.equal(new Set(Object.values(B.LETRAS)).size, 33));
prueba('de la k a la t = de la a a la j + punto 3', () => [...'klmnopqrst'].forEach((l, i) => assert.equal(B.LETRAS[l], [...B.LETRAS['abcdefghij'[i]] + '3'].sort().join(''))));
prueba('u v x y z = a b c d e + puntos 3 y 6', () => [...'uvxyz'].forEach((l, i) => assert.equal(B.LETRAS[l], [...B.LETRAS['abcde'[i]] + '36'].sort().join(''))));
prueba('mayúscula: «La» lleva el signo 46', () => assert.equal(pts('La'), '46 123 1'));
prueba('números: «2026» lleva un solo signo de número', () => assert.equal(pts('2026'), '3456 12 245 12 124'));
prueba('decimales: «3,5» no repite el signo', () => assert.equal(pts('3,5'), '3456 14 2 15'));
prueba('«8b» pone el punto 5 para cortar el número', () => assert.equal(pts('8b'), '3456 125 5 12'));
prueba('«8 b» no necesita corte', () => assert.equal(pts('8 b'), '3456 125 12'));
prueba('signos: «¿Qué?»', () => assert.equal(pts('¿Qué?'), '26 46 12345 136 2346 26'));
prueba('Unicode: «sí» = ⠎⠌', () => assert.equal(B.aUnicode(B.traducir('sí')), '⠎⠌'));
prueba('leer() devuelve la misma letra', () => Object.entries(B.LETRAS).forEach(([l, p]) => assert.equal(B.leer(p).v, l)));
prueba('avisa de lo que no sabe traducir', () => assert.equal(B.traducir('@')[0].falta, '@'));

/* ---- Señas ---- */
const todas = Senas.todas();
prueba('hay 110 señas y ninguna repetida', () => { assert.equal(todas.length, 110); assert.equal(new Set(todas.map(s => s.id)).size, 110); });
prueba('están las 29 letras del curso de LSB, con G, H, CH, LL y Ñ', () => 'A B C CH D E F G H I J K L LL M N Ñ O P Q R S T U V W X Y Z'.split(' ').forEach(l => assert(LSB.alfabeto.some(s => s.label === l), l)));
prueba('toda seña tiene descripción y categoría', () => todas.forEach(s => { assert(s.texto.length > 10, s.label); assert(CATEGORIAS[s.cat], s.label); }));
prueba('toda seña se puede calcular de principio a fin sin errores', () => todas.forEach(s => {
  const L = Senas.compilar(s); const n = 60;
  for (let i = 0; i <= n; i++) { const e = Senas.estado(L, L.dur * i / n); [e.R, e.L].filter(Boolean).forEach(m => { [...m.p, ...m.m.flat(), ...m.pose.f.flat(), ...m.pose.t.flat()].forEach(v => assert(Number.isFinite(v), s.label)); }); }
}));
prueba('los brazos alcanzan: ninguna mano queda más lejos que el brazo estirado', () => todas.filter(s => !s.mano).forEach(s => Senas.compilar(s).pistas.forEach(k => [[k.R, -1], [k.L, 1]].forEach(([m, x]) => { const d = Math.hypot(m.p[0] - 1.5 * x, m.p[1] + .36, m.p[2] + .08); assert(d < 4.9, s.label + ' ' + d.toFixed(2)); }))));
prueba('ninguna mano se mueve a saltos (velocidad máxima)', () => todas.filter(s => !s.mano).forEach(s => { const L = Senas.compilar(s); let a = null; for (let t = 0; t < L.dur - 340; t += 16) { const e = Senas.estado(L, t); if (a) { const d = Math.hypot(...e.R.p.map((v, i) => v - a[i])); assert(d < .75, s.label + ' ' + t + ' ' + d.toFixed(2)); } a = e.R.p; } }));
prueba('deletrear separa CH, LL, RR y conserva la Ñ', () => assert.equal(Senas.partir('Chuño, calle, perro 7').map(s => s.label).join(' '), 'CH U Ñ O C A LL E P E RR O 7'));
prueba('deletrear quita tildes', () => assert.equal(Senas.partir('José').map(s => s.label).join(''), 'JOSE'));

/* ---- Páginas ---- */
const pag = fs.readdirSync(raiz).filter(f => f.endsWith('.html'));
prueba('no queda ningún video .mp4 ni referencias a ellos', () => { assert(!fs.existsSync(path.join(raiz, 'videos'))); [...pag, ...fs.readdirSync(path.join(raiz, 'js')).map(f => 'js/' + f)].forEach(f => assert(!/\.mp4|videos-data/.test(fs.readFileSync(path.join(raiz, f), 'utf8')), f)); });
prueba('todos los enlaces y archivos internos existen', () => pag.forEach(f => { const h = fs.readFileSync(path.join(raiz, f), 'utf8'); for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) { if (/^(https?:|#|mailto:)/.test(u)) continue; assert(fs.existsSync(path.join(raiz, u.split('#')[0])), f + ' -> ' + u); } }));
prueba('cada data-sena de las páginas existe en el catálogo', () => pag.forEach(f => { for (const [, id] of fs.readFileSync(path.join(raiz, f), 'utf8').matchAll(/data-sena="([^"]+)"/g)) assert(Senas.buscar(id), f + ' -> ' + id); }));
prueba('cada página tiene título, descripción e idioma', () => pag.forEach(f => { const h = fs.readFileSync(path.join(raiz, f), 'utf8'); assert(/<title>.+<\/title>/.test(h) && /name="description" content=".{30,}"/.test(h) && /lang="es-BO"/.test(h), f); }));

console.log('\n' + ok + ' bien, ' + mal + ' mal'); process.exit(mal ? 1 : 0);
