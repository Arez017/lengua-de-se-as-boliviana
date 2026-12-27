/* =====================================================================
   Aprendiendo con las Manos · motor.js
   Dibuja en 3D (WebGL, sin librerías) a Illa, el personaje que hace las
   señas, y la mano que deletrea. Todo sale de este código: no hay videos.

   Uso:  Motor.dibujar(canvas, estado, opciones)
   El "estado" lo calcula js/reproductor.js a partir de js/senas-data.js.
   Licencia MIT.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Vectores ---------- */
  const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const esc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lar = a => Math.hypot(a[0], a[1], a[2]);
  const nor = a => { const l = lar(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mez = (a, b, t) => a + (b - a) * t;
  const mezV = (a, b, t) => [mez(a[0], b[0], t), mez(a[1], b[1], t), mez(a[2], b[2], t)];
  const RAD = Math.PI / 180;

  /* Matriz 3x3 como tres columnas [x, y, z] */
  const m3v = (m, v) => sum(sum(esc(m[0], v[0]), esc(m[1], v[1])), esc(m[2], v[2]));
  const m3m = (a, b) => [m3v(a, b[0]), m3v(a, b[1]), m3v(a, b[2])];
  const rotX = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
  const rotY = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
  const rotZ = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
  const IDENT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  /* Base ortonormal con el eje Y hacia "y" y el Z lo más cerca posible de "z" */
  function base(y, z) {
    y = nor(y);
    let x = cru(y, z);
    if (lar(x) < 1e-4) x = cru(y, Math.abs(y[0]) < .9 ? [1, 0, 0] : [0, 0, 1]);
    x = nor(x);
    return [x, y, cru(x, y)];
  }
  function m4(m, p, e) {
    e = e || 1;
    return new Float32Array([m[0][0] * e, m[0][1] * e, m[0][2] * e, 0, m[1][0] * e, m[1][1] * e, m[1][2] * e, 0,
      m[2][0] * e, m[2][1] * e, m[2][2] * e, 0, p[0], p[1], p[2], 1]);
  }

  /* ---------- Medidas de la mano (derecha, palma hacia +Z, pulgar hacia +X) ---------- */
  const DEDOS = [
    { b: [.315, .93, .02], l: [.50, .31, .25], r: [.134, .127, .118, .104] },
    { b: [.105, .985, .035], l: [.56, .35, .26], r: [.136, .129, .120, .106] },
    { b: [-.105, .945, .03], l: [.52, .33, .25], r: [.130, .123, .115, .101] },
    { b: [-.300, .84, .0], l: [.41, .24, .22], r: [.117, .110, .102, .090] }
  ];
  const PULGAR = { b: [.23, .16, .08], l: [.44, .36, .31], r: [.190, .158, .140, .116] };

  /* Puntos de cada articulación de un dedo según sus ángulos [abrir, nudillo, medio, punta] */
  function cadenaDedo(i, a) {
    const D = DEDOS[i];
    let m = m3m(rotZ(-a[0]), rotX(a[1])), p = D.b;
    const pts = [p], mats = [m];
    p = sum(p, m3v(m, [0, D.l[0], 0])); pts.push(p);
    m = m3m(m, rotX(a[2])); mats.push(m);
    p = sum(p, m3v(m, [0, D.l[1], 0])); pts.push(p);
    m = m3m(m, rotX(a[3])); mats.push(m);
    p = sum(p, m3v(m, [0, D.l[2], 0])); pts.push(p);
    return { pts, mats };
  }
  /* El pulgar se define por tres puntos; aquí se respetan los largos reales */
  function cadenaPulgar(t) {
    const pts = [PULGAR.b];
    for (let i = 0; i < 3; i++) pts.push(sum(pts[i], esc(nor(res(t[i], pts[i])), PULGAR.l[i])));
    return pts;
  }
  /* Resuelve el pulgar para que su punta llegue a un punto (FABRIK) */
  function pulgarHacia(meta, guia) {
    let p = cadenaPulgar(guia);
    for (let n = 0; n < 24; n++) {
      p[3] = meta.slice();
      for (let i = 2; i >= 0; i--) p[i] = sum(p[i + 1], esc(nor(res(p[i], p[i + 1])), PULGAR.l[i]));
      p[0] = PULGAR.b;
      for (let i = 0; i < 3; i++) p[i + 1] = sum(p[i], esc(nor(res(p[i + 1], p[i])), PULGAR.l[i]));
    }
    return p.slice(1);
  }

  /* ---------- Mallas ---------- */
  function capsula(L, r0, r1, seg) {
    const N = seg || 18, A = 7, pos = [], nrm = [], idx = [], k = (r0 - r1) / L, ang = Math.asin(Math.max(-1, Math.min(1, k)));
    const anillos = [];
    for (let i = 0; i <= A; i++) { const t = -Math.PI / 2 + (ang + Math.PI / 2) * i / A; anillos.push([0, r0, t]); }
    for (let i = 0; i <= A; i++) { const t = ang + (Math.PI / 2 - ang) * i / A; anillos.push([L, r1, t]); }
    for (const [y, r, t] of anillos) for (let j = 0; j <= N; j++) {
      const f = j / N * Math.PI * 2, n = [Math.cos(t) * Math.cos(f), Math.sin(t), Math.cos(t) * Math.sin(f)];
      pos.push(n[0] * r, y + n[1] * r, n[2] * r); nrm.push(...n);
    }
    for (let i = 0; i < anillos.length - 1; i++) for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return { pos, nrm, idx };
  }

  /* Convierte una función de distancia en malla suave ("surface nets") */
  function mallaDe(fn, a, b, paso) {
    const n = [0, 1, 2].map(i => Math.ceil((b[i] - a[i]) / paso) + 1), [X, Y, Z] = n;
    const g = new Float32Array(X * Y * Z), id = (x, y, z) => x + X * (y + Y * z);
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++)
      g[id(x, y, z)] = fn([a[0] + x * paso, a[1] + y * paso, a[2] + z * paso]);
    const v = new Int32Array(X * Y * Z).fill(-1), pos = [], nrm = [], idx = [];
    const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
      const d = []; let m = 0;
      for (let c = 0; c < 8; c++) { d[c] = g[id(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2))]; if (d[c] < 0) m++; }
      if (m === 0 || m === 8) continue;
      let s = [0, 0, 0], k = 0;
      for (const [p, q] of E) if ((d[p] < 0) !== (d[q] < 0)) {
        const t = d[p] / (d[p] - d[q]);
        s[0] += (p & 1) + t * ((q & 1) - (p & 1)); s[1] += (p >> 1 & 1) + t * ((q >> 1 & 1) - (p >> 1 & 1)); s[2] += (p >> 2) + t * ((q >> 2) - (p >> 2)); k++;
      }
      const P = [a[0] + (x + s[0] / k) * paso, a[1] + (y + s[1] / k) * paso, a[2] + (z + s[2] / k) * paso], h = paso * .5;
      v[id(x, y, z)] = pos.length / 3; pos.push(...P);
      nrm.push(...nor([fn([P[0] + h, P[1], P[2]]) - fn([P[0] - h, P[1], P[2]]), fn([P[0], P[1] + h, P[2]]) - fn([P[0], P[1] - h, P[2]]), fn([P[0], P[1], P[2] + h]) - fn([P[0], P[1], P[2] - h])]));
    }
    const cara = (p, q, r, s, inv) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; inv ? idx.push(p, r, q, p, s, r) : idx.push(p, q, r, p, r, s); };
    for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
      const o = g[id(x, y, z)] < 0;
      if (o !== (g[id(x + 1, y, z)] < 0)) cara(v[id(x, y - 1, z - 1)], v[id(x, y, z - 1)], v[id(x, y, z)], v[id(x, y - 1, z)], !o);
      if (o !== (g[id(x, y + 1, z)] < 0)) cara(v[id(x - 1, y, z - 1)], v[id(x, y, z - 1)], v[id(x, y, z)], v[id(x - 1, y, z)], o);
      if (o !== (g[id(x, y, z + 1)] < 0)) cara(v[id(x - 1, y - 1, z)], v[id(x, y - 1, z)], v[id(x, y, z)], v[id(x - 1, y, z)], !o);
    }
    return { pos, nrm, idx };
  }
  const suave = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const dCap = (p, a, b, r, r2) => { const pa = res(p, a), ba = res(b, a), h = Math.max(0, Math.min(1, pun(pa, ba) / pun(ba, ba))); return lar(res(pa, esc(ba, h))) - mez(r, r2 === undefined ? r : r2, h); };
  const dElip = (p, c, r) => { const q = res(p, c), k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };

  const CABEZA = [0, 2.12, 0], R_CAB = [.96, 1.17, 1.0];

  function construirMallas() {
    const M = {};
    DEDOS.forEach((D, i) => D.l.forEach((l, j) => { M['d' + i + j] = capsula(l, D.r[j], D.r[j + 1]); }));
    PULGAR.l.forEach((l, j) => { M['p' + j] = capsula(l, PULGAR.r[j], PULGAR.r[j + 1]); });
    M.palma = mallaDe(p => {
      const q = [p[0], p[1], p[2] * 1.12];
      let d = dCap(q, [.10, .10, 0], [.29, .86, .01], .19, .165);
      d = suave(d, dCap(q, [.03, .08, 0], [.10, .90, .02], .19, .17), .16);
      d = suave(d, dCap(q, [-.05, .08, 0], [-.10, .87, .02], .19, .165), .16);
      d = suave(d, dCap(q, [-.10, .10, .01], [-.285, .76, 0], .19, .15), .16);
      d = suave(d, dCap(q, [0, -.25, 0], [0, .12, 0], .20, .21), .2);
      return d;
    }, [-.65, -.55, -.42], [.65, 1.25, .42], .045);
    M.una = mallaDe(p => dElip(p, [0, 0, 0], [.062, .085, .03]), [-.1, -.12, -.06], [.1, .12, .06], .02);
    M.brazo = capsula(2.45, .56, .44, 24);
    M.antebrazo = capsula(1.85, .44, .315, 24);
    M.puno = mallaDe(p => Math.max(lar([p[0], 0, p[2]]) - .36, Math.abs(p[1]) - .13) - .05, [-.5, -.3, -.5], [.5, .3, .5], .06);
    M.muneca = capsula(.5, .235, .215);
    M.cabeza = mallaDe(p => {
      let d = dElip(p, [0, 0, 0], R_CAB);
      d = suave(d, dElip(p, [0, -.62, .22], [.62, .56, .68]), .3);
      d = suave(d, dElip(p, [0, -.10, 1.0], [.11, .15, .12]), .12);
      d = suave(d, dElip(p, [-.97, -.08, -.05], [.13, .24, .17]), .06);
      d = suave(d, dElip(p, [.97, -.08, -.05], [.13, .24, .17]), .06);
      return d;
    }, [-1.25, -1.35, -1.2], [1.25, 1.35, 1.3], .075);
    /* Pelo: melena corta con raya al costado */
    M.pelo = mallaDe(p => {
      let c = dElip(p, [0, .13, -.10], [1.10, 1.27, 1.14]);
      c = suave(c, dElip(p, [0, -.62, -.42], [1.16, .98, .80]), .35);
      const r = p[0] + .34, linea = r > 0 ? .74 - .62 * Math.pow(r, 1.7) : .74 - 1.9 * Math.pow(-r, 1.6);
      const cara = Math.min(linea - p[1], p[2] - .02 - .16 * Math.max(0, -p[1]), 1.02 - Math.abs(p[0]) * .98 + Math.max(0, p[2]) * .5);
      return Math.max(c, cara * .7);
    }, [-1.4, -1.8, -1.5], [1.4, 1.6, 1.3], .05);
    M.cuello = capsula(1.0, .47, .44, 22);
    M.torso = mallaDe(p => {
      const s = [Math.abs(p[0]), p[1], p[2]];
      let d = dElip(s, [0, -1.0, -.05], [1.62, 1.35, .82]);
      d = suave(d, dCap(s, [0, -.15, -.05], [1.45, -.38, -.05], .56, .52), .5);
      d = suave(d, dElip(s, [0, -3.0, -.05], [1.38, 1.9, .78]), .6);
      return d;
    }, [-2.2, -3.9, -1.2], [2.2, .8, 1.2], .13);
    M.escote = mallaDe(p => { const q = Math.hypot(p[0], p[2] * 1.05) - .60; return Math.hypot(q, p[1] + .10 * p[2]) - .13; }, [-.9, -.35, -.9], [.9, .35, .9], .06);
    return M;
  }

  /* ---------- WebGL ---------- */
  const VS = `attribute vec3 aP,aN;uniform mat4 uM,uV,uPr;uniform float uB;varying vec3 vN,vL,vP;
void main(){vL=aP;vec3 n=normalize(mat3(uM)*aN);vec4 w=uM*vec4(aP,1.);w.xyz+=n*uB;vec4 v=uV*w;vP=v.xyz;vN=mat3(uV)*n;gl_Position=uPr*v;}`;
  const FS = `precision mediump float;varying vec3 vN,vL,vP;uniform vec3 uC,uS;uniform float uPlano,uCara;uniform sampler2D uT;
void main(){if(uPlano>.5){gl_FragColor=vec4(uC,1.);return;}
vec3 n=normalize(vN);float d=dot(n,normalize(vec3(-.45,.75,.62)))*.5+.5;
vec3 c=mix(uS,uC,smoothstep(.34,.62,d));c=mix(c,min(uC*1.09+.03,vec3(1.)),smoothstep(.80,.96,d)*.75);
c=mix(uS*.92,c,smoothstep(.05,.42,n.z));
if(uCara>.5&&vL.z>.25){vec2 u=vec2(vL.x/2.2+.5,.5-vL.y/2.2);vec4 t=texture2D(uT,u);c=mix(c,t.rgb,t.a);}
gl_FragColor=vec4(c,1.);}`;

  const COL = {
    piel: [.80, .53, .36], pielS: [.60, .35, .25], una: [.95, .78, .68], unaS: [.80, .58, .48],
    ropa: [.13, .20, .46], ropaS: [.07, .11, .30], vivo: [.98, .70, .16], vivoS: [.82, .50, .06],
    pelo: [.16, .11, .13], peloS: [.08, .05, .08], linea: [.09, .08, .22], lineaPiel: [.28, .13, .13]
  };

  let gl, cv, prog, U, mallas, texCara, caraActual = '', lienzoCara, falla = false;

  function iniciar() {
    if (gl || falla) return !!gl;
    cv = document.createElement('canvas'); cv.width = cv.height = 512;
    gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) { falla = true; return false; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'aP'); gl.bindAttribLocation(prog, 1, 'aN'); gl.linkProgram(prog); gl.useProgram(prog);
    U = {}; ['uM', 'uV', 'uPr', 'uB', 'uC', 'uS', 'uPlano', 'uCara', 'uT'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    const datos = construirMallas(); mallas = {};
    for (const n in datos) {
      const d = datos[n], buf = (t, a) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b; };
      mallas[n] = { p: buf(gl.ARRAY_BUFFER, new Float32Array(d.pos)), n: buf(gl.ARRAY_BUFFER, new Float32Array(d.nrm)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d.idx)), c: d.idx.length };
    }
    lienzoCara = document.createElement('canvas'); lienzoCara.width = lienzoCara.height = 256;
    texCara = gl.createTexture(); caraActual = '';
    gl.bindTexture(gl.TEXTURE_2D, texCara);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    return true;
  }

  /* La cara se pinta en 2D: cejas, ojos y boca cambian porque en la LSB el rostro también habla */
  function pintarCara(c) {
    const llave = [c.ceja, c.ceno, c.ojo, c.boca, c.abre, c.lado].map(v => Math.round((v || 0) * 12)).join();
    if (llave === caraActual) return; caraActual = llave;
    const g = lienzoCara.getContext('2d'), e = 256 / 2.2, X = x => 128 + x * e, Y = y => 128 - y * e;
    g.clearRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(224,92,84,.28)'; g.beginPath(); g.ellipse(X(s * .60), Y(-.30), 17, 11, 0, 0, 7); g.fill();
      const ap = Math.max(0, c.ojo), ex = X(s * .39), ey = Y(.12);
      if (ap > .22) {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, 15, 17 * ap, 0, 0, 7); g.fill();
        g.save(); g.clip(); g.fillStyle = '#2a1712'; g.beginPath(); g.arc(ex + (c.lado || 0) * 5, ey + 1, 10.5, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 3.5 + (c.lado || 0) * 5, ey - 3.5, 3.2, 0, 7); g.fill(); g.restore();
        g.strokeStyle = '#1c1024'; g.lineWidth = 4.5; g.beginPath(); g.ellipse(ex, ey, 15.5, 17 * ap, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else { g.strokeStyle = '#1c1024'; g.lineWidth = 4.5; g.beginPath(); g.ellipse(ex, ey - 3, 14, 7, 0, .25, Math.PI - .25); g.stroke(); }
      const by = .42 + c.ceja * .10, inc = c.ceno;
      g.strokeStyle = '#241318'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(X(s * .22), Y(by - inc * .11)); g.quadraticCurveTo(X(s * .40), Y(by + .09), X(s * .58), Y(by + inc * .02 - .02)); g.stroke();
    }
    const by = Y(-.53), an = 25 - Math.abs(c.abre) * 7, cu = c.boca * 13;
    if (c.abre > .15) {
      g.fillStyle = '#6d1f2b'; g.strokeStyle = '#8f3a35'; g.lineWidth = 5; g.beginPath();
      g.moveTo(X(0) - an, by - cu * .4); g.quadraticCurveTo(X(0), by - 5 * (1 - c.boca), X(0) + an, by - cu * .4); g.quadraticCurveTo(X(0), by + 10 + 22 * c.abre, X(0) - an, by - cu * .4); g.fill(); g.stroke();
    } else { g.strokeStyle = '#8f3a35'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0) - an, by - cu * .5); g.quadraticCurveTo(X(0), by + cu, X(0) + an, by - cu * .5); g.stroke(); }
    gl.bindTexture(gl.TEXTURE_2D, texCara); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzoCara);
  }

  /* ---------- Armado de la escena ---------- */
  let cola;
  const pon = (m, mat, p, c, s, o) => cola.push({ m, M: m4(mat, p, (o && o.e) || 1), c, s, cara: o && o.cara, l: (o && o.l) || COL.linea, sl: o && o.sl, esp: o && o.esp });

  /* Mano completa. H = {p: muñeca, m: base 3x3, pose}. izq = mano izquierda (espejo) */
  function ponMano(H, izq) {
    const esp = izq ? -1 : 1;
    /* Para la izquierda se refleja el eje X local y se corrige el sentido de las caras */
    const Mx = izq ? [esc(H.m[0], -1), H.m[1], H.m[2]] : H.m;
    const pt = q => sum(H.p, m3v(Mx, q)), op = { l: COL.lineaPiel, esp: izq };
    const pie = (n, a, z) => { const b = base(a[1], z); if (izq) b[0] = esc(b[0], -1); return b; };
    cola.push({ m: 'palma', M: m4(Mx, H.p), c: COL.piel, s: COL.pielS, l: COL.lineaPiel, esp: izq });
    for (let i = 0; i < 4; i++) {
      const c = cadenaDedo(i, H.pose.f[i]);
      for (let j = 0; j < 3; j++) pon('d' + i + j, m3m(Mx, c.mats[j]), pt(c.pts[j]), COL.piel, COL.pielS, op);
      const mu = c.mats[2], pu = sum(c.pts[2], m3v(mu, [0, DEDOS[i].l[2] * .72, -DEDOS[i].r[3] * .86]));
      pon('una', m3m(Mx, mu), pt(pu), COL.una, COL.unaS, { sl: 1, esp: izq, e: i === 3 ? .85 : 1 });
    }
    const p = cadenaPulgar(H.pose.t);
    for (let j = 0; j < 3; j++) {
      const y = nor(res(p[j + 1], p[j])), b = base(y, [-.6, .1, .8]);
      pon('p' + j, m3m(Mx, b), pt(p[j]), COL.piel, COL.pielS, op);
      if (j === 2) {
        /* La uña mira al lado contrario de la yema */
        const lado = nor(res([.75, 0, -.45], esc(y, pun([.75, 0, -.45], y)))), bu = base(y, esc(lado, -1));
        pon('una', m3m(Mx, bu), pt(sum(sum(p[2], esc(y, PULGAR.l[2] * .74)), esc(lado, .098))), COL.una, COL.unaS, { sl: 1, esp: izq, e: 1.12 });
      }
    }
  }

  /* Codo por cinemática inversa: hombro y muñeca fijos, el codo busca abajo y afuera */
  function codo(h, w, L1, L2, polo) {
    let d = res(w, h), D = Math.min(lar(d), L1 + L2 - .02); d = nor(d);
    const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), alto = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    let q = res(polo, esc(d, pun(polo, d))); q = nor(q);
    return { c: sum(sum(h, esc(d, a)), esc(q, alto)), w: sum(h, esc(d, D)) };
  }
  const HOMBRO = [1.5, -.36, -.08], L_BRAZO = 2.45, L_ANTE = 2.32;

  function ponBrazo(H, izq) {
    const s = izq ? 1 : -1, h = [HOMBRO[0] * s, HOMBRO[1], HOMBRO[2]];
    const polo = H.polo ? [H.polo[0] * s, H.polo[1], H.polo[2]] : [s * .75, -1, -.25];
    const r = codo(h, H.p, L_BRAZO, L_ANTE, polo);
    H.p = r.w;
    pon('brazo', base(res(r.c, h), [0, 0, 1]), h, COL.ropa, COL.ropaS);
    const y = nor(res(r.w, r.c)), b = base(y, [0, 0, 1]);
    pon('antebrazo', b, r.c, COL.ropa, COL.ropaS);
    pon('puno', b, sum(r.c, esc(y, 1.86)), COL.vivo, COL.vivoS);
    pon('muneca', b, sum(r.c, esc(y, L_ANTE - .48)), COL.piel, COL.pielS, { l: COL.lineaPiel });
    ponMano(H, izq);
  }

  function escenaPersona(E) {
    const c = E.cab || [0, 0, 0], mc = m3m(m3m(rotY(c[0]), rotX(c[1])), rotZ(c[2])), piv = [0, 1.0, -.1];
    const pc = sum(piv, m3v(mc, res(CABEZA, piv)));
    pon('torso', IDENT, [0, 0, 0], COL.ropa, COL.ropaS);
    pon('cuello', base([0, 1, .06], [0, 0, 1]), [0, .12, -.08], COL.piel, COL.pielS, { l: COL.lineaPiel });
    pon('escote', IDENT, [0, .30, -.04], COL.vivo, COL.vivoS);
    pon('cabeza', mc, pc, COL.piel, COL.pielS, { cara: 1, l: COL.lineaPiel });
    pon('pelo', mc, pc, COL.pelo, COL.peloS);
    ponBrazo(E.L, true); ponBrazo(E.R, false);
  }
  function escenaMano(E) {
    const H = E.R, d = nor(H.brazo || [0, -1, 0]), b = base(esc(d, -1), [0, 0, 1]);
    pon('muneca', b, sum(H.p, esc(d, .46)), COL.piel, COL.pielS, { l: COL.lineaPiel });
    pon('puno', b, sum(H.p, esc(d, .62)), COL.vivo, COL.vivoS);
    pon('antebrazo', b, sum(H.p, esc(d, 2.48)), COL.ropa, COL.ropaS);
    ponMano(H, false);
  }

  function pasada(contorno, grosor) {
    for (const o of cola) {
      if (contorno && o.sl) continue;
      const m = mallas[o.m];
      gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      gl.uniformMatrix4fv(U.uM, false, o.M);
      gl.uniform3fv(U.uC, contorno ? o.l : o.c); gl.uniform3fv(U.uS, o.s);
      gl.uniform1f(U.uPlano, contorno ? 1 : 0); gl.uniform1f(U.uB, contorno ? grosor : 0); gl.uniform1f(U.uCara, !contorno && o.cara ? 1 : 0);
      /* Las piezas reflejadas (mano izquierda) tienen las caras al revés */
      gl.cullFace((contorno ? !o.esp : !!o.esp) ? gl.FRONT : gl.BACK);
      gl.drawElements(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, 0);
    }
  }

  /**
   * Dibuja un estado en un <canvas> 2D.
   * op.modo: 'persona' | 'mano' · op.giro: grados · op.zurdo: espejo · op.zoom
   */
  function dibujar(destino, E, op) {
    if (!iniciar()) return false;
    op = op || {};
    const w = destino.width, h = destino.height;
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    const mano = op.modo === 'mano';
    cola = [];
    if (mano) escenaMano(E); else { pintarCara(E.cara); escenaPersona(E); }
    gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const centro = mano ? (E.centro || [0, 1, 0]) : [0, .62, 0], alto = (mano ? 3.0 : 6.7) / (op.zoom || 1), dist = mano ? 13 : 26;
    const f = 2 * dist / alto, asp = w / h, n = dist - 9, le = dist + 9, k = asp < 1 ? asp : 1;
    const pr = new Float32Array([f * k / asp, 0, 0, 0, 0, f * k, 0, 0, 0, 0, (le + n) / (n - le), -1, 0, 0, 2 * le * n / (n - le), 0]);
    const R = m3m(rotX(op.sube || 0), rotY(op.giro || 0)), t = esc(m3v(R, centro), -1);
    const V = m4(R, [t[0], t[1], t[2] - dist]);
    gl.useProgram(prog); gl.uniformMatrix4fv(U.uV, false, V); gl.uniformMatrix4fv(U.uPr, false, pr);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texCara); gl.uniform1i(U.uT, 0);
    pasada(false, 0); pasada(true, mano ? .021 : .032);
    const g = destino.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    if (op.zurdo) g.setTransform(-1, 0, 0, 1, w, 0);
    g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    return true;
  }

  window.Motor = { dibujar, disponible: iniciar, cadenaDedo, cadenaPulgar, pulgarHacia, DEDOS, base, v: { sum, res, esc, nor, lar, mez, mezV, m3v, m3m, pun, cru, rotX, rotY, rotZ } };
})();
