/* =====================================================================
   senas-data.js · Banco de señas animadas (Lengua de Señas Boliviana)

   Cada seña es una lista de pasos. Un paso se escribe así:

     [milisegundos, 'mano derecha', 'mano izquierda', {cara, cab, pausa}]

   Y cada mano así:

     'FORMA  LUGAR  CONTACTO  DEDOS  PALMA  dx,dy,dz'
      |      |      |         |      |      └ ajuste fino (dx + = hacia el centro)
      |      |      |         |      └ hacia dónde mira la palma
      |      |      |         └ hacia dónde apuntan los dedos
      |      |      └ qué parte de la mano toca ese lugar
      |      └ punto del cuerpo (ver LUGARES en reproductor.js)
      └ nombre de js/poses.js

   Direcciones: arr aba ade atr cen fue (arriba, abajo, adelante, atrás,
   al centro, afuera). Se combinan con + y peso: 'arr+.5cen'.
   Atajos: '='  la izquierda copia a la derecha en espejo
           '-'  brazo en reposo      ''  se queda como estaba

   rev: true  -> seña con más dudas: revisarla primero con una persona sorda.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Ayudantes ---------- */
  /* Repite una lista de pasos n veces */
  const rep = (n, pasos) => Array.from({ length: n }, () => pasos).flat();
  /* Mueve en círculo. mano = texto sin el ajuste; c = centro; r = radio */
  function circ(n, mano, c, r, izq, op) {
    const s = [];
    for (let i = 0; i <= n * 8; i++) {
      const a = Math.PI / 2 - i * Math.PI / 4, q = [c[0] + r * Math.cos(a) * (op && op.inv ? -1 : 1), c[1] + r * Math.sin(a), c[2]].map(v => v.toFixed(2)).join();
      s.push([i ? 115 : 420, mano + ' ' + q, izq === '=' ? '=' : izq || '-', { lineal: i > 0, ...(op || {}) }]);
    }
    return s;
  }
  const feliz = { cara: 'feliz' }, duda = { cara: 'duda' }, triste = { cara: 'triste' };

  /* Trozos que se repiten en varias señas */
  const BUENO = [
    [420, 'plana boca yemas arr+.35cen atr', 'plana centro palma cen+.35ade arr .1,-.9,0', { cara: 'feliz', pausa: 60 }],
    [520, 'plana izq:palma dorso cen+.5ade arr 0,.02,0', '', { cara: 'feliz', pausa: 140 }]
  ];
  const HOMBRE = [
    [430, 'abrazo frente yemas cen+.35arr atr+.5aba -.15,.05,.12', '-', {}],
    [240, 'pinza frente yemas cen+.35arr atr+.5aba -.32,.05,.45', '', {}],
    [240, 'abrazo frente yemas cen+.35arr atr+.5aba -.15,.05,.12', '', {}],
    [240, 'pinza frente yemas cen+.35arr atr+.5aba -.32,.05,.45', '', { pausa: 80 }]
  ];
  const MUJER = [
    [430, '10 mandibula pulgar arr+.55cen ade+.2cen -.1,.12,.1', '-', {}],
    [330, '10 menton pulgar arr+.55cen ade+.2cen -.32,.12,.08', '', { pausa: 60 }],
    [260, '10 mandibula pulgar arr+.55cen ade+.2cen -.1,.12,.1', '', {}],
    [330, '10 menton pulgar arr+.55cen ade+.2cen -.32,.12,.08', '', { pausa: 80 }]
  ];
  const cuna = (x, y, cab) => ['plana punto palma cen+.12arr arr+.4atr ' + (.75 + x).toFixed(2) + ',' + (-1.45 + y).toFixed(2) + ',1.45', 'plana punto palma cen+.12arr arr+.4atr ' + (.75 - x).toFixed(2) + ',' + (-1.85 - y).toFixed(2) + ',1.65', { cara: 'ternura', cab }];
  const BEBE = [
    [480, ...cuna(0, 0, [0, 10, 0])],
    ...rep(2, [[360, ...cuna(.28, .10, [10, 12, -7])], [420, ...cuna(-.28, -.10, [-10, 12, 7])]])
  ];
  const JUNTOS = [
    [420, '1 centro indice ade+.25cen+.6arr aba -.45,.15,.5', '=', {}],
    [240, '1 centro indice ade+.1cen+.6arr aba -.15,.15,.5', '=', { pausa: 60 }],
    [200, '1 centro indice ade+.25cen+.6arr aba -.45,.15,.5', '=', {}],
    [240, '1 centro indice ade+.1cen+.6arr aba -.15,.15,.5', '=', { pausa: 120 }]
  ];
  const CASADOS = [
    [420, 'abrazo centro palma cen+.4ade aba -.2,.1,.1', 'abrazo centro palma cen+.4ade arr .05,-1.0,.1', {}],
    [300, 'abrazo izq:palma palma cen+.55ade aba 0,.10,0', '', { pausa: 420, cara: 'feliz' }]
  ];
  const CHAU = [
    [430, '5 lado centro arr+.35fue ade', '-', feliz],
    ...rep(3, [[190, '5 lado centro arr+.45cen ade .12,0,0', '', feliz], [190, '5 lado centro arr+.45fue ade -.12,0,0', '', feliz]])
  ];
  const GRACIAS = [
    [430, 'plana boca yemas arr+.45cen atr -.22,-.08,.05', '=', feliz],
    [520, 'plana centro centro arr+.7ade+.15cen atr+.6arr -.85,.35,.7', '=', { cara: 'feliz', pausa: 260, cab: [0, 8, 0] }]
  ];
  const ESTA_BIEN = [
    [430, 'planaAb pecho pulgar arr+.2ade cen -.05,.35,.05', '-', feliz],
    [300, 'planaAb pecho pulgar arr+.3ade cen -.05,.30,.75', '', feliz],
    [260, 'planaAb pecho pulgar arr+.2ade cen -.05,.35,.05', '', feliz],
    [320, 'planaAb pecho pulgar arr+.3ade cen -.05,.30,.85', '', { cara: 'feliz', pausa: 260 }]
  ];
  const TARDE = [
    [460, 'plana punto muneca arr+.1ade ade -.75,-.05,1.75', 'plana punto palma cen aba .55,-1.55,1.05', {}],
    [620, 'plana punto muneca ade+.42arr aba+.35ade -.65,-.55,2.25', '', { pausa: 280 }]
  ];

  /* ---------- Vocabulario (personaje completo) ---------- */
  const s = (label, texto, k, op) => ({ label, texto, k, ...(op || {}) });

  const saludos = [
    s('Hola', 'Mano plana en la sien y se aleja hacia afuera, como un saludo militar suave.', [
      [440, 'plana sien medio arr+.95cen ade+.55aba -.05,.12,.12', '-', { cara: 'feliz', pausa: 90 }],
      [420, 'plana sien medio arr+.1cen ade -.95,.55,.75', '', { cara: 'feliz', pausa: 320 }]]),
    s('Chau', 'Mano abierta a la altura del hombro; se mueve de lado a lado.', CHAU),
    s('Buenos días', '«Bueno»: la mano baja del mentón a la otra palma. «Día»: el antebrazo se levanta como el sol, con la otra mano en el codo.', [...BUENO,
      [480, 'plana punto muneca ade+.4cen arr -.55,-1.45,2.2', 'plana punto palma cen aba .75,-1.75,1.0', feliz],
      [700, 'plana punto muneca arr+.1cen atr -.75,-.1,1.75', '', { cara: 'feliz', pausa: 320 }]], { foto: 3 }),
    s('Buenas tardes', '«Bueno» y luego el antebrazo, apoyado sobre la otra mano, se inclina hacia adelante: el sol va bajando.', [...BUENO, ...TARDE], { foto: 3 }),
    s('Buenas noches', '«Bueno» y luego la mano doblada cae sobre la muñeca de la otra: el sol se esconde.', [...BUENO,
      [460, 'doblada punto muneca ade+.35cen aba -.55,-.35,1.55', 'plana punto palma cen aba .15,-1.35,1.55', feliz],
      [380, 'doblada izq:dorso muneca ade+.35cen aba -.30,.26,-.1', '', { cara: 'feliz', pausa: 420 }]], { foto: 3 }),
    s('Gracias', 'Las dos manos salen del mentón hacia adelante, con las palmas hacia ti.', GRACIAS),
    s('Por favor', 'Palma abierta sobre el pecho, en círculos.', circ(2, 'plana pecho palma cen+.3arr atr', [-.1, .15, .05], .34, '-', { cara: 'feliz' })),
    s('Permiso', 'La mano doblada barre dos veces la otra palma, desde el centro hacia la punta de los dedos.', [
      [460, 'doblada izq:palma yemas cen+.2ade aba -.15,.05,0', 'plana centro palma cen+.45ade arr .1,-.8,.1', {}],
      ...rep(2, [[330, 'doblada izq:yemas yemas cen+.2ade aba 0,.05,0', '', {}], [300, 'doblada izq:palma yemas cen+.2ade aba -.15,.12,0', '', {}]])]),
    s('¿Cómo estás?', 'Los nudillos juntos giran hacia arriba y se abren; después señalas a la otra persona. Cejas fruncidas: es una pregunta.', [
      [460, 'doblada centro nudillos cen+.2aba aba+.7atr -.10,-.35,-.1', '=', duda],
      [560, 'relajada centro centro arr+.7ade+.2cen arr+.7atr -.62,-.35,.3', '=', { cara: 'duda', pausa: 160 }],
      [420, '1 centro indice ade+.35cen cen+.4aba -.35,.55,.4', '-', duda],
      [240, '1 centro indice ade+.35cen cen+.4aba -.35,.50,1.0', '', { cara: 'duda', pausa: 320, cab: [0, 6, 6] }]]),
    s('Estoy bien', 'El pulgar de la mano abierta toca el pecho y la mano avanza un poco.', ESTA_BIEN)
  ];

  const dias = [
    s('Lunes', 'La letra L girando en círculos.', circ(2, 'L lado centro arr ade', [0, .1, 0], .32)),
    s('Martes', 'La letra M girando en círculos.', circ(2, 'M lado centro arr ade', [0, .1, 0], .32)),
    s('Miércoles', 'Las letras M e I, con un giro corto.', [
      [430, 'M lado centro arr ade 0,0,0', '-', { pausa: 160 }], [300, 'I lado centro arr ade .1,.25,0', '', { pausa: 120 }],
      ...circ(1, 'I lado centro arr ade', [0, .05, 0], .25)], { rev: true }),
    s('Jueves', 'La letra J: el meñique dibuja un gancho, dos veces.', rep(2, [
      [400, 'I lado centro arr ade 0,.45,0', '-', {}], [260, 'I lado centro arr ade 0,-.05,0', '', {}],
      [300, 'I lado centro arr+.7cen cen+.3atr .30,-.30,.1', '', {}], [240, 'I lado centro arr+.2cen atr+.2cen .52,.0,.1', '', { pausa: 80 }]])),
    s('Viernes', 'La letra V girando en círculos.', circ(2, 'V lado centro arr ade', [0, .1, 0], .32)),
    s('Sábado', 'Las dos manos en S hacen círculos hacia afuera.', circ(2, 'S lado centro arr ade', [.1, .25, 0], .36, '=', { inv: true })),
    s('Domingo', 'Las dos palmas abiertas al frente hacen círculos hacia afuera.', circ(2, 'plana lado centro arr ade', [.35, -.15, .1], .36, '=', { inv: true })),
    s('Hoy', 'Puño con el pulgar hacia abajo, delante del pecho; baja dos veces.', [
      [460, '10 pecho centro cen ade -.05,1.0,.95', '-', {}],
      ...rep(2, [[220, '10 pecho centro cen ade -.05,.65,.95', '', { pausa: 90 }], [220, '10 pecho centro cen ade -.05,1.0,.95', '', {}]])]),
    s('Ayer', 'El pulgar toca cerca de la boca y va hacia atrás, al lado de la oreja.', [
      [440, '10 menton pulgar arr+.6cen ade -.40,.35,.05', '-', { pausa: 110 }],
      [440, '10 oreja pulgar arr+.5cen ade+.2cen -.12,.0,.15', '', { pausa: 320 }]]),
    s('Mañana', 'El pulgar toca la mejilla y avanza hacia adelante: el día que viene.', [
      [440, '10 mejilla pulgar arr+.2ade cen -.10,.0,.05', '-', { pausa: 110 }],
      [480, '10 mejilla pulgar ade+.45arr cen -.55,-.55,1.5', '', { pausa: 340 }]]),
    s('Pasado mañana', 'Como «mañana», pero la mano avanza con dos saltos: dos días.', [
      [440, '10 mejilla pulgar arr+.2ade cen -.10,.0,.05', '-', { pausa: 90 }],
      [340, '10 mejilla pulgar ade+.6arr cen -.45,-.45,.95', '', { pausa: 80 }],
      [200, '10 mejilla pulgar ade+.6arr cen -.50,-.05,1.25', '', {}],
      [260, '10 mejilla pulgar ade+.35arr cen -.60,-.75,1.75', '', { pausa: 340 }]])
  ];

  const colores = [
    s('Rojo', 'El índice toca los labios y baja doblándose.', rep(2, [
      [420, '1 boca indice arr+.15cen atr 0,.0,.06', '-', { pausa: 70 }], [280, 'X menton indice arr+.15cen atr 0,-.1,.18', '', { pausa: 80 }]]), { tono: '#d92b2b' }),
    s('Azul', 'De la letra A a la letra L, bajando la mano.', [
      [440, 'A lado centro arr ade .1,.95,-.2', '-', { pausa: 240 }], [320, '1 lado centro arr ade 0,.65,0', '', {}],
      [360, 'L lado centro arr ade -.1,.0,.1', '', { pausa: 320 }]], { rev: true, tono: '#2450c8' }),
    s('Amarillo', 'El puño gira junto a la mejilla y baja con el pulgar arriba.', [
      [440, 'A mejilla pulgar arr+.35cen ade+.4cen -.12,.0,.05', '-', { pausa: 160 }],
      [520, '10 lado centro ade+.25arr cen .05,-.9,.1', '', { pausa: 320 }]], { rev: true, tono: '#f5c211' }),
    s('Verde', 'La letra V baja temblando un poco.', [
      [430, 'V lado centro arr ade .1,.65,0', '-', {}],
      ...[.4, .15, -.1, -.35].map((y, i) => [170, 'V lado centro arr+' + (i % 2 ? '.3cen' : '.3fue') + ' ade 0,' + y + ',0', '', {}])], { tono: '#2a9d4a' }),
    s('Naranja', 'La mano se abre y se cierra delante de la boca, como exprimiendo una naranja.', rep(3, [
      [280, 'abrazo menton centro arr+.35cen cen+.3atr -.15,.05,.45', '-', {}], [230, 'S menton centro arr+.35cen cen+.3atr -.15,-.12,.45', '', { pausa: 40 }]]), { tono: '#f07f13' }),
    s('Celeste', 'La letra C baja en diagonal desde la altura de la cara.', [
      [440, 'C lado centro arr cen+.3ade .2,1.15,-.1', '-', { pausa: 160 }], [700, 'C lado centro arr cen+.3ade -.2,-.45,.2', '', { pausa: 260 }]], { tono: '#62b8ee' }),
    s('Lila', 'La letra L sale de junto a la boca hacia afuera y abajo.', [
      [440, 'L boca indice arr+.3cen ade -.25,.15,.1', '-', { pausa: 180 }], [560, 'L lado centro arr ade -.1,-.1,.1', '', { pausa: 300 }]], { rev: true, tono: '#9a63d1' }),
    s('Café', 'La letra C junto a la boca se inclina, como tomando de una taza.', [
      [440, 'CH menton pulgar arr+.55cen cen+.35ade -.12,-.30,.20', '-', {}],
      ...rep(2, [[300, 'CH menton pulgar arr+1.1cen cen+.35ade -.12,-.12,.20', '', { cab: [0, -7, 0] }], [300, 'CH menton pulgar arr+.55cen cen+.35ade -.12,-.30,.20', '', {}]])], { tono: '#7b4a2a' }),
    s('Rosado', 'Índice y medio juntos rozan los labios hacia abajo, dos veces.', [
      [430, 'U boca medio arr+.25cen atr 0,.05,.06', '-', {}],
      ...rep(2, [[250, 'U menton medio arr+.25cen atr 0,.0,.14', '', {}], [230, 'U boca medio arr+.25cen atr 0,.05,.06', '', {}]])], { tono: '#ef7fae' }),
    s('Blanco', 'Mano abierta sobre el pecho que se aleja juntando los dedos.', [
      [440, '5 pecho palma cen+.3arr atr -.1,.1,.06', '-', { pausa: 150 }], [520, 'pinza pecho palma cen+.3arr atr -.25,.1,1.25', '', { pausa: 280 }]], { tono: '#ffffff' }),
    s('Negro', 'La mano plana cruza la frente hacia afuera.', [
      [450, 'plana frente indice cen+.1arr aba+.25ade .55,.0,.12', '-', { pausa: 90 }], [560, 'plana frente indice cen+.1arr aba+.25ade -.6,.02,.05', '', { pausa: 260 }]], { tono: '#1b1b20' })
  ];

  const T_ = (lugar, d) => [[430, 'T ' + lugar + ' centro arr+.35cen ade ' + d(0), '-', {}], ...rep(3, [[150, 'T ' + lugar + ' centro arr+.6cen ade ' + d(.1), '', {}], [150, 'T ' + lugar + ' centro arr+.15cen ade ' + d(-.1), '', {}]])];
  const PR = lugar => [[430, 'V ' + lugar + ' medio cen+.45arr ade+.3aba -.28,.05,.12', '-', {}], ...rep(2, [[260, 'V ' + lugar + ' medio arr+.45cen ade -.42,.35,.25', '', {}], [260, 'V ' + lugar + ' medio cen+.45arr ade+.3aba -.28,.05,.12', '', {}]])];
  const SO = (lugar, y) => [[430, 'S ' + lugar + ' centro arr+.3cen atr -.55,' + y + ',.2', '-', {}], ...rep(2, [[280, 'S ' + lugar + ' centro arr+.1cen ade -.62,' + y + ',.3', '', {}], [280, 'S ' + lugar + ' centro arr+.3cen atr -.55,' + y + ',.2', '', {}]])];
  const familia = [
    s('Familia', 'Las dos manos en F, juntas, dibujan un círculo hacia adelante hasta volver a encontrarse.', [
      [450, 'F centro indice arr+.1cen ade -.14,.45,-.3', '=', { cara: 'feliz', pausa: 160 }],
      [420, 'F centro centro arr cen -1.15,.25,.35', '=', feliz],
      [440, 'F centro canto arr+.1cen atr+.2arr -.08,.10,.75', '=', { cara: 'feliz', pausa: 320 }]]),
    s('Mamá', 'Mano abierta: el pulgar toca el mentón dos veces.', [
      [430, '5 menton pulgar arr+.1fue ade+.2cen -.30,-.04,.02', '-', feliz],
      ...rep(2, [[200, '5 menton pulgar arr+.1fue ade+.2cen -.62,-.04,.25', '', feliz], [200, '5 menton pulgar arr+.1fue ade+.2cen -.30,-.04,.02', '', { cara: 'feliz', pausa: 80 }]])]),
    s('Papá', 'Mano abierta: el pulgar toca la frente dos veces.', [
      [430, '5 frente pulgar arr+.45fue ade+.2cen -.42,-.12,-.05', '-', feliz],
      ...rep(2, [[200, '5 frente pulgar arr+.45fue ade+.2cen -.75,-.10,.2', '', feliz], [200, '5 frente pulgar arr+.45fue ade+.2cen -.42,-.12,-.05', '', { cara: 'feliz', pausa: 80 }]])]),
    s('Hija', '«Mujer» y luego «bebé»: el pulgar recorre la mandíbula y los brazos acunan.', [...MUJER, ...BEBE]),
    s('Hijo', '«Hombre» y luego «bebé»: la visera de la gorra y los brazos que acunan.', [...HOMBRE, ...BEBE]),
    s('Hermana', '«Mujer» y luego los dos índices se juntan.', [...MUJER, ...JUNTOS]),
    s('Hermano', '«Hombre» y luego los dos índices se juntan.', [...HOMBRE, ...JUNTOS]),
    s('Bebé', 'Los brazos acunan de lado a lado.', BEBE),
    s('Mujer', 'El pulgar recorre la mandíbula hasta el mentón, dos veces.', MUJER),
    s('Hombre', 'La mano toma la visera de una gorra imaginaria, dos veces.', HOMBRE),
    s('Abuela', 'Los puños salen del mentón y se abren hacia adelante, una generación más atrás.', [
      [450, 'S menton nudillos arr+.25cen cen+.3atr -.30,-.05,.35', 'S menton nudillos arr cen -1.05,-.25,1.1', { pausa: 140 }],
      [360, '5 menton nudillos arr+.15fue cen+.35ade -.75,-.25,.85', '5 menton nudillos arr+.15fue cen+.35ade -1.55,-.35,1.5', {}],
      [240, '5 menton nudillos arr+.15fue cen+.35ade -.85,-.50,1.1', '5 menton nudillos arr+.15fue cen+.35ade -1.70,-.60,1.75', { pausa: 340 }]]),
    s('Abuelo', 'Igual que «abuela», pero sale desde la frente.', [
      [450, 'S frente nudillos arr+.3cen cen+.3atr -.45,-.05,.25', 'S frente nudillos arr cen -1.20,-.20,1.0', { pausa: 140 }],
      [360, '5 frente nudillos arr+.4fue cen+.35ade -.95,-.35,.7', '5 frente nudillos arr+.3fue cen+.35ade -1.65,-.40,1.4', {}],
      [240, '5 frente nudillos arr+.4fue cen+.35ade -1.05,-.60,.95', '5 frente nudillos arr+.3fue cen+.35ade -1.80,-.65,1.6', { pausa: 340 }]]),
    s('Tía', 'La letra T tiembla junto a la mandíbula.', T_('mandibula', v => (-.55 + v).toFixed(2) + ',.05,.25')),
    s('Tío', 'La letra T tiembla junto a la sien.', T_('sien', v => (-.55 + v).toFixed(2) + ',.10,.25')),
    s('Prima', 'Índice y medio abiertos se balancean junto a la mejilla.', PR('mandibula')),
    s('Primo', 'Índice y medio abiertos se balancean junto a la sien.', PR('sien')),
    s('Sobrina', 'La letra S gira junto a la mandíbula.', SO('mandibula', '.05')),
    s('Sobrino', 'La letra S gira junto a la sien.', SO('sien', '.10')),
    s('Esposa', '«Mujer» y luego las manos se toman: casados.', [...MUJER.slice(0, 2), ...CASADOS]),
    s('Esposo', '«Hombre» y luego las manos se toman: casados.', [...HOMBRE.slice(0, 2), ...CASADOS]),
    s('Novio o novia', 'Los puños juntos con los pulgares arriba, que se inclinan como dos cabecitas.', [
      [460, '10 centro nudillos cen+.35ade atr+.25arr -.05,-.2,0', '=', feliz],
      ...rep(3, [[220, '10d centro nudillos cen+.35ade atr+.25arr -.05,-.2,0', '=', feliz], [220, '10 centro nudillos cen+.35ade atr+.25arr -.05,-.2,0', '=', feliz]])], { rev: true })
  ];

  const frases = [
    s('Muchas gracias por tu tiempo', '«Gracias» con las dos manos y luego el índice toca la muñeca, donde va el reloj.', [...GRACIAS,
      [480, 'X izq:muneca indice cen+.3aba aba 0,.45,0', 'S centro centro cen+.2ade aba .15,-.95,-.1', feliz],
      ...rep(2, [[200, 'X izq:muneca indice cen+.3aba aba 0,.24,0', '', { cara: 'feliz', pausa: 90 }], [190, 'X izq:muneca indice cen+.3aba aba 0,.45,0', '', feliz]])]),
    s('Disculpa por llegar tarde', '«Disculpa»: la mano barre la otra palma, con cara de pena. «Tarde»: el antebrazo se inclina hacia adelante.', [
      [460, 'doblada izq:palma yemas cen+.2ade aba -.15,.06,0', 'plana centro palma cen+.45ade arr .1,-.8,.1', { cara: 'triste', cab: [0, 8, -8] }],
      ...rep(2, [[320, 'doblada izq:yemas yemas cen+.2ade aba 0,.06,0', '', { cara: 'triste', cab: [0, 8, -8] }], [280, 'doblada izq:palma yemas cen+.2ade aba -.15,.12,0', '', { cara: 'triste', cab: [0, 8, -8] }]]),
      ...TARDE.map(p => [p[0], p[1], p[2], { ...p[3], cara: 'triste' }])]),
    s('No te preocupes, está bien', 'Las dos palmas bajan con calma y luego «está bien» con el pulgar en el pecho.', [
      [480, '5 lado centro arr+.55ade ade+.4aba .0,.75,-.1', '=', feliz],
      [720, '5 lado centro ade+.35arr aba .25,-.75,.2', '=', { cara: 'feliz', pausa: 160, cab: [0, 5, 0] }], ...ESTA_BIEN]),
    s('Que te vaya muy bien en tu día', '«Bien» con la mano que avanza desde el pecho y «día» con el índice que dibuja el camino del sol.', [...ESTA_BIEN.slice(0, 2),
      [480, '1 punto muneca arr+.65cen ade .55,-.45,1.9', '-', feliz],
      [360, '1 punto muneca arr ade -.35,-.05,1.9', '', { cara: 'feliz', lineal: true }],
      [360, '1 punto muneca arr+.4fue ade -1.35,-.35,1.7', '', { cara: 'feliz', pausa: 300 }]]),
    s('Cuídate mucho, chau', 'Una mano en V golpea dos veces sobre la otra: «cuídate». Luego te despides.', [
      [470, 'V izq:dedo muneca ade+.35cen+.35arr cen -.1,.55,.0', 'V centro centro ade+.45cen+.1arr cen -.05,-1.0,.0', feliz],
      ...rep(2, [[230, 'V izq:dedo muneca ade+.35cen+.2arr cen -.1,.22,.0', '', { cara: 'feliz', pausa: 90 }], [230, 'V izq:dedo muneca ade+.35cen+.35arr cen -.1,.6,.0', '', feliz]]), ...CHAU], { rev: true })
  ];

  const expresiones = [
    s('De nada', 'La mano sale del mentón y baja con la palma hacia arriba.', [
      [440, 'plana menton yemas arr+.4cen atr -.05,-.02,.08', '-', feliz],
      [560, 'planaAb centro palma ade+.45cen arr -.45,-.55,.2', '', { cara: 'feliz', pausa: 340, cab: [0, 7, 5] }]]),
    s('Buen provecho', 'La palma frota el estómago en círculos.', circ(2, 'plana estomago palma cen atr', [.05, .75, .05], .30, '-', { cara: 'feliz' })),
    s('Éxito', 'Los índices salen de las comisuras de la boca, giran y suben.', [
      [440, '1 boca indice arr+.35cen atr -.32,.0,.08', '=', feliz],
      [460, '1 lado centro arr ade .15,.85,-.1', '=', { cara: 'alegre', pausa: 320 }]]),
    s('Excelente', 'Pulgar arriba que avanza con firmeza.', [
      [440, '10 centro centro ade+.2arr cen -.45,.15,-.4', '-', feliz], [300, '10 centro centro ade+.2arr cen -.45,.25,.8', '', { cara: 'alegre', pausa: 420, cab: [0, 7, 0] }]]),
    s('Cansado', 'Las puntas de los dedos en el pecho; las manos y los hombros se dejan caer.', [
      [450, 'doblada pecho yemas cen+.1arr atr -.55,.25,.06', '=', { cara: 'neutro', pausa: 100 }],
      [650, 'doblada pecho yemas cen+.75aba atr+.5arr -.60,-.25,.12', '=', { cara: 'dormido', pausa: 420, cab: [0, 20, 9] }]]),
    s('Aburrido', 'El índice junto a la nariz gira, con cara de fastidio.', [
      [450, '1 nariz indice cen+.75arr atr -.22,-.02,.0', '-', { cara: 'fastidio', cab: [0, 8, 9] }],
      ...rep(2, [[320, '1 nariz indice cen+.75arr aba+.3ade -.22,-.02,.0', '', { cara: 'fastidio', cab: [0, 10, 11] }], [320, '1 nariz indice cen+.75arr atr -.22,-.02,.0', '', { cara: 'fastidio', cab: [0, 8, 9] }]])]),
    s('Preocupado', 'Las manos pasan una tras otra delante de la cara, con el ceño fruncido.', rep(2, [
      [380, 'plana centro centro arr+.5cen cen+.6ade .05,1.35,.05', 'plana centro centro arr+.3cen cen+.6ade -.75,.0,.2', { cara: 'preocupado' }],
      [380, 'plana centro centro arr+.3cen cen+.6ade -.75,.0,.2', 'plana centro centro arr+.5cen cen+.6ade .05,1.35,.05', { cara: 'preocupado' }]])),
    s('Confundido, no sé', 'El índice toca la sien y luego las dos manos en garra giran una sobre otra.', [
      [440, '1 sien indice arr+.6cen ade+.3aba -.05,.05,.08', '-', { cara: 'duda', pausa: 160, cab: [0, 0, 8] }],
      [440, 'garra centro palma cen+.5ade aba -.1,.35,.0', 'garra centro palma cen+.5ade arr -.1,-.95,.0', duda],
      ...rep(2, [[240, 'garra centro palma cen+.5ade aba .25,.35,.25', 'garra centro palma cen+.5ade arr .2,-.95,-.2', { cara: 'duda', lineal: true }], [240, 'garra centro palma cen+.5ade aba .0,.35,.4', 'garra centro palma cen+.5ade arr -.1,-.95,.0', { cara: 'duda', lineal: true }],
        [240, 'garra centro palma cen+.5ade aba -.3,.35,.1', 'garra centro palma cen+.5ade arr -.4,-.95,.2', { cara: 'duda', lineal: true }], [240, 'garra centro palma cen+.5ade aba -.1,.35,-.1', 'garra centro palma cen+.5ade arr -.1,-.95,.3', { cara: 'duda', lineal: true }]])]),
    s('Chisme', 'Las dos manos abren y cierran los dedos junto a la boca, turnándose.', rep(3, [
      [240, 'picoAb boca centro arr+.55cen cen+.5ade -1.15,-.30,.3', 'pico boca centro arr+.35cen cen+.5ade -1.65,-.35,.4', { cara: 'picaro' }],
      [240, 'pico boca centro arr+.35cen cen+.5ade -1.65,-.35,.4', 'picoAb boca centro arr+.55cen cen+.5ade -1.15,-.30,.3', { cara: 'picaro' }]]))
  ];

  const MIL = [
    [430, '1 lado centro arr atr .15,.25,.1', '-', { pausa: 280 }],
    [460, 'doblada punto yemas cen aba -.55,-.15,2.0', 'plana centro palma arr+.55ade cen -.35,-.5,.0', {}],
    [260, 'doblada izq:palma yemas cen atr+.3aba -.03,.0,.0', '', { pausa: 240 }]
  ];
  const numerosEspeciales = [
    s('Mil', 'El número 1 y luego las puntas de los dedos tocan la otra palma.', MIL),
    s('Millón', 'Como «mil», pero con dos toques sobre la palma.', [...MIL,
      [240, 'doblada izq:palma yemas cen atr+.3aba -.6,.3,.1', '', {}], [260, 'doblada izq:yemas yemas cen atr+.3aba -.03,-.1,.0', '', { pausa: 320 }]])
  ];

  /* ---------- Letras y números (solo la mano) ----------
     Aquí el paso es [ms, forma, dedos, palma, 'x,y' (movimiento), brazo] */
  const m = (label, texto, k, op) => ({ label, texto, k, mano: true, ...(op || {}) });
  const fija = (forma, dedos, palma, brazo) => [[0, forma, dedos || 'arr', palma || 'ade', '0,0', brazo]];
  const lat = 'cen+.45ade';

  const alfabeto = [
    m('A', 'Puño cerrado con el pulgar al costado.', fija('A')),
    m('B', 'Cuatro dedos juntos y rectos; el pulgar cruza la palma.', fija('B')),
    m('C', 'La mano forma una C, vista de lado.', fija('C', 'arr', lat)),
    m('CH', 'Como la C, pero más cerrada.', fija('CH', 'arr', lat)),
    m('D', 'Índice arriba; los demás dedos se juntan con el pulgar.', fija('D', 'arr', 'ade+.35cen')),
    m('E', 'Dedos doblados con las yemas cerca del pulgar.', fija('E')),
    m('F', 'Índice y pulgar se tocan; los otros tres, arriba.', fija('F')),
    m('G', 'Índice y pulgar apuntan de lado, paralelos.', fija('G', 'cen+.12arr', 'atr+.15cen', 'fue+.9aba')),
    m('H', 'Índice y medio juntos apuntan de lado.', fija('H', 'cen+.12arr', 'atr+.15cen', 'fue+.9aba')),
    m('I', 'Solo el meñique arriba.', fija('I')),
    m('J', 'El meñique dibuja una J en el aire.', [[0, 'I', 'arr', 'ade', '0,.30'], [420, 'I', 'arr', 'ade', '0,-.10'], [340, 'I', 'arr+.6cen', 'cen+.3atr', '-.15,-.22'], [340, 'I', 'arr+.35cen', 'atr+.3cen', '-.05,.05', '', 350]]),
    m('K', 'Índice arriba, medio adelante y el pulgar entre los dos.', fija('K', 'arr', 'ade+.15cen')),
    m('L', 'Índice arriba y pulgar al costado: una L.', fija('L')),
    m('LL', 'La L se desplaza hacia el costado.', [[0, 'L', 'arr', 'ade', '.35,0', '', 120], [520, 'L', 'arr', 'ade', '-.35,0', '', 300]]),
    m('M', 'Índice, medio y anular bajan sobre el pulgar.', fija('M')),
    m('N', 'Índice y medio bajan sobre el pulgar.', fija('N')),
    m('Ñ', 'La N se mueve de lado a lado.', [[0, 'N', 'arr+.22cen', 'ade', '.16,0'], [240, 'N', 'arr+.22fue', 'ade', '-.16,0'], [240, 'N', 'arr+.22cen', 'ade', '.16,0'], [240, 'N', 'arr+.22fue', 'ade', '-.16,0']]),
    m('O', 'Todos los dedos se juntan con el pulgar en un círculo.', fija('O', 'arr', lat)),
    m('P', 'Como la K, pero apuntando hacia abajo.', fija('P', 'cen+.32aba', 'aba+.3atr', 'fue+.35aba')),
    m('Q', 'Como la G, pero apuntando hacia abajo.', fija('Q', 'aba+.3cen', 'cen+.45atr', 'fue+.35arr')),
    m('R', 'Índice y medio cruzados.', fija('R')),
    m('RR', 'La R se desplaza hacia el costado.', [[0, 'R', 'arr', 'ade', '.35,0', '', 120], [520, 'R', 'arr', 'ade', '-.35,0', '', 300]]),
    m('S', 'Puño cerrado con el pulgar por delante.', fija('S')),
    m('T', 'Puño con el índice doblado y el pulgar cruzando su punta.', fija('T', 'arr', 'ade+.25cen')),
    m('U', 'Índice y medio juntos, arriba.', fija('U')),
    m('V', 'Índice y medio separados.', fija('V')),
    m('W', 'Índice, medio y anular separados.', fija('W')),
    m('X', 'Índice en forma de gancho.', fija('X', 'arr', 'ade+.9cen')),
    m('Y', 'Pulgar y meñique extendidos.', fija('Y')),
    m('Z', 'El índice dibuja una Z en el aire.', [[0, '1', 'arr+.35ade', 'ade', '.42,.22'], [380, '1', 'arr+.35ade', 'ade', '-.42,.22'], [460, '1', 'arr+.35ade', 'ade', '.42,-.30'], [380, '1', 'arr+.35ade', 'ade', '-.42,-.30', '', 300]])
  ];
  const numeros = [
    m('0', 'Los dedos forman un círculo.', fija('O', 'arr', lat)),
    m('1', 'Índice arriba, con el dorso hacia afuera.', fija('1', 'arr', 'atr')),
    m('2', 'Índice y medio, con el dorso hacia afuera.', fija('V', 'arr', 'atr')),
    m('3', 'Pulgar, índice y medio.', fija('3', 'arr', 'atr')),
    m('4', 'Cuatro dedos, sin el pulgar.', fija('4', 'arr', 'atr')),
    m('5', 'Los cinco dedos abiertos.', fija('5', 'arr', 'atr')),
    m('6', 'El pulgar toca el meñique.', fija('6')),
    m('7', 'El pulgar toca el anular.', fija('7')),
    m('8', 'El pulgar toca el medio.', fija('8')),
    m('9', 'El pulgar toca el índice.', fija('9')),
    m('10', 'Puño con el pulgar arriba, que se agita.', [[0, '10', 'ade+.45cen', 'cen+.45atr', '0,0'], [170, '10', 'ade+.45cen', 'cen+.45atr+.35arr', '0,0'], [170, '10', 'ade+.45cen', 'cen+.45atr', '0,0'], [170, '10', 'ade+.45cen', 'cen+.45atr+.35arr', '0,0']])
  ];

  window.LSB = {
    alfabeto, numeros, numerosEspeciales, saludos, dias, colores, familia, frases, expresiones
  };
  /* Nombre bonito, nivel y lección del curso de la UCB de cada categoría */
  window.CATEGORIAS = {
    alfabeto: { nombre: 'Alfabeto', nivel: 'basico', ucb: 1 },
    numeros: { nombre: 'Números', nivel: 'basico', ucb: 2 },
    numerosEspeciales: { nombre: 'Mil y millón', nivel: 'basico', ucb: 2 },
    saludos: { nombre: 'Saludos', nivel: 'basico', ucb: 3 },
    dias: { nombre: 'Días', nivel: 'intermedio', ucb: 12 },
    colores: { nombre: 'Colores', nivel: 'intermedio', ucb: 11 },
    familia: { nombre: 'Familia', nivel: 'intermedio', ucb: 4 },
    frases: { nombre: 'Frases', nivel: 'avanzado', ucb: 3 },
    expresiones: { nombre: 'Expresiones', nivel: 'avanzado', ucb: 17 }
  };
  for (const c in window.LSB) window.LSB[c].forEach(i => { i.cat = c; i.id = c + ':' + i.label; });
})();
