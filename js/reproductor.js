/* =====================================================================
   reproductor.js · Convierte los pasos de senas-data.js en movimiento
   y los muestra en tarjetas, juegos y en la ventana grande.
   ===================================================================== */
(function () {
  'use strict';
  const { sum, res, esc, nor, mez, mezV, m3v } = Motor.v;

  /* ---------- Cuerpo ---------- */
  const LUGARES = {
    frente: [0, 2.78, 1.0], sien: [-.88, 2.42, .55], oreja: [-1.05, 1.95, .05], nariz: [0, 2.0, 1.22],
    mejilla: [-.66, 1.78, .78], boca: [0, 1.6, 1.08], menton: [0, 1.16, .98], mandibula: [-.72, 1.46, .62],
    pecho: [0, -.95, .92], estomago: [0, -2.15, .92], centro: [0, -.35, 1.95], lado: [-1.75, .45, 1.55], punto: [0, 0, 0]
  };
  const DIR = { arr: [0, 1, 0], aba: [0, -1, 0], ade: [0, 0, 1], atr: [0, 0, -1], cen: [1, 0, 0], fue: [-1, 0, 0] };
  const dir = t => nor(t.split('+').reduce((a, p) => { const m = p.match(/^([\d.]*)([a-z]+)$/); return sum(a, esc(DIR[m[2]], m[1] ? +m[1] : 1)); }, [0, 0, 0]));

  /* Punto de la mano (en sus propias medidas) que hace contacto */
  function contacto(n, pose) {
    const punta = i => Motor.cadenaDedo(i, pose.f[i]).pts[3];
    switch (n) {
      case 'indice': return punta(0);
      case 'medio': return punta(1);
      case 'menique': return punta(3);
      case 'pulgar': return Motor.cadenaPulgar(pose.t)[3];
      case 'yemas': return esc([0, 1, 2, 3].map(punta).reduce(sum), .25);
      case 'dedo': return Motor.cadenaDedo(0, pose.f[0]).pts[1];
      case 'palma': return [0, .6, .22];
      case 'dorso': return [0, .6, -.24];
      case 'nudillos': return [0, .98, 0];
      case 'canto': return [-.42, .6, 0];
      case 'centro': return [0, .8, 0];
      default: return [0, 0, 0];
    }
  }
  const REPOSO = { p: [-2.15, -4.55, .45], y: [.05, -1, .05], z: [1, 0, 0], pose: Poses.P.relajada };

  /* Lee 'FORMA LUGAR CONTACTO DEDOS PALMA dx,dy,dz' (siempre como mano derecha) */
  function leerMano(txt, izq) {
    const [forma, lugar, cont, dedos, palma, aj] = txt.trim().split(/\s+/), pose = Poses.P[forma];
    if (!pose) throw new Error('No existe la forma ' + forma);
    const y = dir(dedos), z = dir(palma), m = Motor.base(y, z);
    let meta;
    if (lugar.startsWith('izq:')) meta = izq.punto(lugar.slice(4)); else meta = LUGARES[lugar];
    if (!meta) throw new Error('No existe el lugar ' + lugar);
    if (aj) meta = sum(meta, aj.split(',').map(Number));
    return { p: res(meta, m3v(m, contacto(cont, pose))), y: m[1], z: m[2], pose };
  }
  const espejo = v => [-v[0], v[1], v[2]];
  function izquierda(h) {
    const y = espejo(h.y), z = espejo(h.z), p = espejo(h.p), x = espejo(Motor.base(h.y, h.z)[0]);
    return { p, y, z, pose: h.pose, punto: n => { const q = contacto(n, h.pose); return sum(p, sum(sum(esc(x, q[0]), esc(y, q[1])), esc(z, q[2]))); } };
  }

  /* ---------- Caras: [ceja, ceño, ojo, boca, abre] ---------- */
  const CARAS = {
    neutro: [0, 0, 1, .25, 0], feliz: [.35, 0, 1, .95, 0], alegre: [.8, 0, 1, 1, .7], ternura: [.35, -.2, .55, .85, 0], duda: [-.1, .85, .9, -.2, 0],
    triste: [.2, -1, .75, -.75, 0], preocupado: [.3, -.9, 1, -.6, .2], dormido: [-.1, -.5, .1, -.3, .3], fastidio: [-.3, .3, .5, -.6, 0], picaro: [.6, .3, .85, .6, .35]
  };

  /* ---------- Compilar una seña en una línea de tiempo ---------- */
  function compilar(sena) {
    if (sena._t) return sena._t;
    const pistas = [];
    let t = 0;
    if (sena.mano) {
      const base0 = {};
      sena.k.forEach((k, i) => {
        const [ms, forma, dedos, palma, mov, brazo, pausa] = k, pose = Poses.P[forma], m = Motor.base(dir(dedos), dir(palma));
        const xy = (mov || '0,0').split(',').map(Number), ps = [0, 1, 2, 3].map(j => Motor.cadenaDedo(j, pose.f[j]).pts[3]).concat([Motor.cadenaPulgar(pose.t)[3], [0, 0, 0], [0, 0, 0]]).map(q => m3v(m, q));
        const med = [0, 1].map(e => (Math.min(...ps.map(q => q[e])) + Math.max(...ps.map(q => q[e]))) / 2);
        if (!i) base0.c = [med[0], med[1], 0];
        t += i ? ms : 0;
        const R = { p: [xy[0], xy[1], 0], y: m[1], z: m[2], pose, brazo: dir(brazo || 'aba+.12fue') };
        pistas.push({ t, R, centro: base0.c });
        const pau = pausa !== undefined ? pausa : 0;
        if (pau) { t += pau; pistas.push({ t, R, centro: base0.c, quieto: 1 }); }
      });
      const fijo = sena.k.length === 1;
      sena._t = { mano: true, fijo, dur: fijo ? 0 : t + 420, pistas, foto: fijo ? 0 : t * .5 };
      return sena._t;
    }
    let R = REPOSO, L = izquierda(REPOSO), cara = 'feliz', cab = [0, 0, 0];
    const mete = (R, L, cara, cab, lineal) => pistas.push({ t, R, L, cara: CARAS[cara], cab, lineal });
    mete(R, L, 'neutro', cab);
    let tMax = 0, foto = 0;
    sena.k.forEach(([ms, r, l, o], i) => {
      o = o || {};
      if (l === '=') L = izquierda(leerMano(r)); else if (l === '-') L = izquierda(REPOSO); else if (l) L = izquierda(leerMano(l));
      if (r === '-') R = REPOSO; else if (r) R = leerMano(r, L);
      t += i ? ms : ms + 120;
      mete(R, L, o.cara || 'neutro', o.cab || [0, 0, 0], o.lineal);
      if (o.pausa) { t += o.pausa; mete(R, L, o.cara || 'neutro', o.cab || [0, 0, 0]); }
      if (i === (sena.foto === undefined ? Math.min(1, sena.k.length - 1) : sena.foto)) foto = t - (o.pausa || 0);
    });
    t += 260; pistas.push({ ...pistas[pistas.length - 1], t });
    t += 460; mete(REPOSO, izquierda(REPOSO), 'neutro', [0, 0, 0]);
    sena._t = { dur: t + 340, pistas, foto, ini: 330 };
    return sena._t;
  }

  /* Interpola orientaciones pasando por el camino corto */
  function giro(a, b, t) {
    const y = nor(mezV(a.y, b.y, t));
    const cerca = Motor.v.pun(a.y, b.y) < -.6 || Motor.v.pun(a.z, b.z) < -.6;
    if (!cerca) return Motor.base(y, mezV(a.z, b.z, t));
    /* Si los ejes son casi opuestos, se usan cuaterniones */
    const q = slerp(cuat(Motor.base(a.y, a.z)), cuat(Motor.base(b.y, b.z)), t);
    return deCuat(q);
  }
  function cuat(m) {
    const [x, y, z] = m, tr = x[0] + y[1] + z[2]; let s;
    if (tr > 0) { s = Math.sqrt(tr + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  }
  function slerp(a, b, t) {
    let d = a.reduce((s, v, i) => s + v * b[i], 0); if (d < 0) { b = b.map(v => -v); d = -d; }
    let u = 1 - t, v = t; if (d < .9995) { const o = Math.acos(d), so = Math.sin(o); u = Math.sin((1 - t) * o) / so; v = Math.sin(t * o) / so; }
    const q = a.map((x, i) => x * u + b[i] * v), l = Math.hypot(...q); return q.map(x => x / l);
  }
  function deCuat([x, y, z, w]) {
    return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
  }
  const suave = t => t * t * (3 - 2 * t);
  function mano(a, b, t) {
    const o = { p: mezV(a.p, b.p, t), m: a === b ? Motor.base(a.y, a.z) : giro(a, b, t), pose: a.pose === b.pose ? a.pose : Poses.mezclar(a.pose, b.pose, t) };
    if (a.brazo) o.brazo = mezV(a.brazo, b.brazo, t);
    return o;
  }

  /* Estado del cuerpo en el instante ms */
  function estado(L, ms) {
    const P = L.pistas; let i = 0;
    while (i < P.length - 2 && P[i + 1].t <= ms) i++;
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
    let t = b.t > a.t ? Math.max(0, Math.min(1, (ms - a.t) / (b.t - a.t))) : 1;
    if (!b.lineal) t = suave(t);
    const E = { R: mano(a.R, b.R, t) };
    if (L.mano) { E.centro = mezV(a.centro, b.centro, t); return E; }
    E.L = mano(a.L, b.L, t); E.cab = mezV(a.cab, b.cab, t);
    const c = a.cara.map((v, k) => mez(v, b.cara[k], t)), pes = (ms % 3300) < 130 ? .1 : 1;
    E.cara = { ceja: c[0], ceno: c[1], ojo: Math.min(c[2], pes), boca: c[3], abre: c[4], lado: 0 };
    return E;
  }

  /* ---------- Escena: una seña dentro de un <canvas> ---------- */
  const vivas = new Set();
  const calma = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zurdo = () => { try { return localStorage.getItem('manos_zurdo') === '1'; } catch (e) { return false; } };

  class Escena {
    constructor(canvas, op) {
      this.c = canvas; this.op = Object.assign({ auto: true, vel: 1, bucle: true, giro: 0, sube: 0, zoom: 1 }, op); this.ms = 0; this.sena = null; this.anda = false; this.visible = true; this.ult = 0;
      canvas.setAttribute('role', 'img');
      this.medir();
      if (window.IntersectionObserver) { this.io = new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; if (this.visible) { this.medir(); this.pintar(); despertar(); } }, { rootMargin: '60px' }); this.io.observe(canvas); }
      vivas.add(this);
    }
    medir() {
      const r = this.c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round((r.width || 240) * d), h = Math.round((r.height || 240) * d);
      const W = Math.min(w, 1000), H = Math.round(h * W / w);
      if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    }
    poner(sena, nombre) {
      this.sena = sena; this.L = compilar(sena); this.ms = this.L.ini || 0;
      this.c.setAttribute('aria-label', nombre === undefined ? 'Seña de «' + sena.label + '». ' + sena.texto : nombre);
      this.anda = this.op.auto && !calma;
      if (!this.anda) this.ms = this.L.foto;
      this.pintar(); despertar(); return this;
    }
    /* Muestra varias letras seguidas: sirve para deletrear */
    deletrear(texto, alCambiar) {
      const lista = partir(texto), pistas = []; let t = 0; const marcas = [];
      lista.forEach((s, i) => {
        const L = compilar(s), ini = i ? 300 : 0; t += ini;
        const prev = lista[i - 1];
        if (prev === s && L.fijo) { const q = L.pistas[0]; pistas.push({ ...q, t: t - 150, R: { ...q.R, p: [.22, .05, 0] } }); }
        marcas.push(t); L.pistas.forEach(q => pistas.push({ ...q, t: t + q.t }));
        t += L.fijo ? 620 : L.dur - 420 + 200; pistas.push({ ...L.pistas[L.pistas.length - 1], t });
      });
      if (!lista.length) return this;
      this.sena = { label: texto }; this.L = { mano: true, pistas, dur: t + 700, foto: 0, marcas }; this.ms = 0; this.alCambiar = alCambiar; this._m = -1;
      this.c.setAttribute('aria-label', 'La mano deletrea «' + texto + '» letra por letra'); this.anda = !calma; this.pintar(); despertar(); return this;
    }
    pintar() {
      if (!this.L) return;
      this.ok = Motor.dibujar(this.c, estado(this.L, this.ms), { modo: this.L.mano ? 'mano' : 'persona', giro: this.op.giro, sube: this.op.sube, zoom: this.op.zoom, zurdo: zurdo() });
      if (!this.ok) sinWebGL(this.c, this.sena);
      if (this.L.marcas && this.alCambiar) { let i = 0; while (i + 1 < this.L.marcas.length && this.L.marcas[i + 1] - 150 <= this.ms) i++; if (i !== this._m) { this._m = i; this.alCambiar(i); } }
    }
    avanzar(dt) {
      if (!this.anda || !this.visible || !this.L || !this.L.dur) return;
      this.ms += dt * this.op.vel;
      if (this.ms >= this.L.dur) { if (this.op.bucle) this.ms = this.ms % this.L.dur; else { this.ms = this.L.foto; this.anda = false; if (this.op.alTerminar) this.op.alTerminar(); } }
      this.pintar();
    }
    andar(si) { this.anda = si === undefined ? !this.anda : si; despertar(); return this.anda; }
    quitar() { vivas.delete(this); if (this.io) this.io.disconnect(); }
  }
  function sinWebGL(c, s) {
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#14225a'; g.textAlign = 'center'; g.font = '600 ' + Math.round(c.width / 15) + 'px sans-serif';
    ['Tu navegador no puede', 'mostrar la animación.', 'Lee la descripción.'].forEach((t, i) => g.fillText(t, c.width / 2, c.height * (.42 + i * .09)));
  }
  /* Reloj único. Si hay muchas tarjetas a la vista se reparte el trabajo:
     en cada cuadro se dibujan las que quepan en ~14 ms y las demás van en el siguiente. */
  let reloj = 0, pedido = false, turno = 0;
  function despertar() { if (!pedido) { pedido = true; reloj = 0; requestAnimationFrame(tic); } }
  function tic(t) {
    const dt = reloj ? Math.min(80, t - reloj) : 16; reloj = t;
    const l = [];
    vivas.forEach(e => { if (!e.c.isConnected) { if (e.visto) e.quitar(); return; } e.visto = true; if (e.anda && e.visible && e.L && e.L.dur) { e.debe = (e.debe || 0) + dt; l.push(e); } });
    if (!l.length) { pedido = false; return; }
    const ini = performance.now(); let n = 0;
    while (n < l.length && (n === 0 || performance.now() - ini < 14)) { const e = l[(turno + n) % l.length]; if (e.debe > 24) { e.avanzar(e.debe); e.debe = 0; } n++; }
    turno = (turno + n) % l.length;
    requestAnimationFrame(tic);
  }
  addEventListener('resize', () => vivas.forEach(e => { if (e.visible) { e.medir(); e.pintar(); } }));

  /* Separa un texto en letras de la LSB (CH, LL y RR cuentan como una) */
  function partir(texto) {
    const t = texto.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ'), out = [];
    for (let i = 0; i < t.length; i++) {
      const dos = t.slice(i, i + 2), s = LSB.alfabeto.find(l => l.label === dos);
      if (s) { out.push(s); i++; continue; }
      const u = LSB.alfabeto.find(l => l.label === t[i]) || LSB.numeros.find(l => l.label === t[i]); if (u) out.push(u);
    }
    return out;
  }

  window.Senas = {
    Escena, compilar, estado, partir, calma,
    buscar: id => Object.values(LSB).flat().find(s => s.id === id),
    todas: cats => (cats || Object.keys(LSB)).flatMap(c => LSB[c]),
    cambiarZurdo(v) { try { localStorage.setItem('manos_zurdo', v ? '1' : '0'); } catch (e) { /* sin guardado */ } vivas.forEach(e => e.visible && e.pintar()); }, zurdo
  };
})();
