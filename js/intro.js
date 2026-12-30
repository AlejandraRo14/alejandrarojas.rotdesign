/* INTRO 3D
   Un único progreso p (0–1) decide toda la escena, así que funciona igual hacia atrás.
   Unidad del mundo: en el plano z = 0, 1 unidad = 1 px CSS. Por eso las piezas pueden
   aterrizar exactamente sobre las portadas HTML del índice. */

import { loadStar } from './star.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (p, a, b) => { const t = ramp(p, a, b); return t * t * (3 - 2 * t); };
const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const FIRST = .2, LAST = .645; // tramo en que los 8 proyectos pasan al frente

/* Imágenes de la cinta. Cada una conserva su proporción: nada se recorta. far = solo en el tramo lejano */
const ART = {
  'julleria':     [{ k: 'c-julleria' }, { k: 'r-julleria' }],
  'crowncode':    [{ k: 'c-crowncode' }, { k: 'r-crowncode' }],
  'julleria-web': [{ k: 'c-julleriaweb' }, { k: 'r-julleriaweb' }],
  'palpito':      [{ k: '4f76c517' }, { k: 'e05fc902', far: true }],
  'gesath':       [{ k: 'gesath-linkedin' }, { k: 'gesath-guia', far: true }],
  'flex':         [{ k: 'c-flex' }],
  'beneath':      [{ k: 'c-beneath' }, { k: 'r-beneath' }],
  'portales':     [{ k: '8938fd6e' }, { k: '927c112b', far: true }]
};

export async function createIntro({ THREE, GLTFLoader, gsap, ScrollTrigger, lenis, fallback }) {
  const { T, open, rotaria, src, tx } = window.AROT;
  const P = window.AROT.P.filter(p => !p.more); // los trabajos adicionales no van en la cinta
  const $ = s => document.querySelector(s);
  const root = document.documentElement, intro = $('.intro'), stage = $('#stage'), canvas = $('#gl');
  const index = $('#projects'), now = $('#now'), tip = $('#tip'), nameEl = $('#name'), dialog = $('#dlg');
  const topEl = $('.intro-top'), subEl = $('.intro-sub'), skip = $('#skip');
  const small = () => innerWidth <= 760;

  await document.fonts.load('400 200px "Bebas Neue"');

  /* ---------- escena ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), world = new THREE.Group();
  const FOV = 50, camera = new THREE.PerspectiveCamera(FOV, 1, 20, 9000);
  scene.add(world);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  let W = 1, H = 1, D = 1, p = 0, travel = 1, dirty = true, dead = false;

  /* ---------- texturas ---------- */
  const texture = img => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.needsUpdate = true;
    return t;
  };
  const load = async url => {
    const i = new Image();
    i.src = url;
    await i.decode();
    const t = texture(i);
    renderer.initTexture(t);
    dirty = true;
    return t;
  };

  /* ---------- foto ---------- */
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { map: { value: null }, on: { value: 0 }, dim: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float on,dim;varying vec2 vUv;
      void main(){
        vec3 c=texture2D(map,vUv).rgb;
        float g=dot(c,vec3(.2126,.7152,.0722));
        // la luz se abre desde la figura
        float d=distance((vUv-vec2(.36,.42))*vec2(1.3,1.),vec2(0.));
        float spot=smoothstep(on*1.15+.02,on*.35,d)*on;
        vec2 e=smoothstep(vec2(0.),vec2(.3,.26),vUv)*smoothstep(vec2(0.),vec2(.3,.26),1.-vUv);e*=e;
        gl_FragColor=vec4(vec3(g*2.7)*spot*e.x*e.y*dim,1.);
        #include <colorspace_fragment>
      }`
  }));
  photo.renderOrder = -10;
  photo.frustumCulled = false;
  world.add(photo);

  /* ---------- nombre: una letra por plano, con textura nítida ---------- */
  let letters = [];
  const letterMat = map => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { map: { value: map }, blur: { value: 1 }, a: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float blur,a;varying vec2 vUv;
      void main(){
        float s;
        if(blur<.004)s=texture2D(map,vUv).a;
        else{s=0.;for(int i=0;i<20;i++){float f=float(i)+.5,r=sqrt(f/20.)*blur*.13,t=f*2.39996;
          s+=texture2D(map,vUv+vec2(cos(t),sin(t))*r,blur*4.).a;}s/=20.;}
        gl_FragColor=vec4(1.,1.,1.,s*a);
      }`
  });
  const reveal = { light: 0, name: 0 };

  // Las letras HTML son la referencia de posición: se separan una vez y luego solo se miden
  nameEl.querySelectorAll('.ln').forEach(ln => { ln.innerHTML = [...ln.textContent].map(c => `<i>${c}</i>`).join(''); });

  function buildName() {
    letters.forEach(l => { world.remove(l.mesh); l.mesh.geometry.dispose(); l.mesh.material.uniforms.map.value.dispose(); l.mesh.material.dispose(); });
    letters = [];
    const box = stage.getBoundingClientRect(), dpr = renderer.getPixelRatio();
    nameEl.querySelectorAll('.ln').forEach((ln, row) => ln.querySelectorAll('i').forEach((el, i) => {
      const r = el.getBoundingClientRect(), em = parseFloat(getComputedStyle(el).fontSize), pad = em * .22;
      const c = document.createElement('canvas'), x = c.getContext('2d'), w = r.width + pad * 2, h = r.height + pad * 2;
      c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      x.scale(c.width / w, c.height / h);
      x.font = `400 ${em}px "Bebas Neue"`;
      x.fillStyle = '#fff';
      const m = x.measureText(el.textContent), A = m.fontBoundingBoxAscent, B = m.fontBoundingBoxDescent;
      x.fillText(el.textContent, pad, pad + (r.height - (A + B)) / 2 + A);
      const t = texture(c); t.colorSpace = THREE.NoColorSpace;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), letterMat(t));
      mesh.renderOrder = 5;
      world.add(mesh);
      letters.push({ mesh, row, i, x: r.left - box.left + r.width / 2 - W / 2, y: H / 2 - (r.top - box.top + r.height / 2) });
    }));
  }

  /* ---------- estrella: modelos/estrella.glb, exportada de estrella_plateada.blend ---------- */
  const star = new THREE.Group();
  let silver = null;
  world.add(star);
  const starReady = loadStar({ THREE, GLTFLoader, renderer }).then(r => { silver = r.material; star.add(r.object); dirty = true; })
    .catch(() => { /* sin el modelo, el resto de la intro sigue */ });
  const key = new THREE.DirectionalLight(0xffffff, 0);
  key.position.set(-1.1, .55, .75);
  scene.add(key);

  /* ---------- cinta ---------- */
  let pieces = [], covers = [], N = 0, tail = 0, NX = 24, NY = 6;
  const maps = {};
  const blank = texture(Object.assign(document.createElement('canvas'), { width: 2, height: 2 }));

  function pieceMaterial() {
    const m = new THREE.MeshBasicMaterial({ map: blank, vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    const win = { value: new THREE.Vector4(0, 0, 1, 1) };
    m.onBeforeCompile = s => {
      s.uniforms.win = win;
      // Vista por detrás, la imagen se invierte en u para que nunca se lea en espejo
      s.fragmentShader = 'uniform vec4 win;\n' + s.fragmentShader.replace('#include <map_fragment>',
        'vec2 q=vMapUv;if(!gl_FrontFacing)q.x=1.-q.x;diffuseColor*=vec4(texture2D(map,win.xy+q*win.zw).rgb,1.);');
    };
    m.customProgramCacheKey = () => 'cinta';
    m.userData.win = win;
    return m;
  }

  function buildRibbon() {
    pieces.forEach(o => { world.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); });
    pieces = []; covers = [];
    const mob = small();
    NX = mob ? 14 : 24; NY = mob ? 4 : 6;
    const list = [];
    // Tramo que pasa al frente: en móvil solo las 8 portadas
    P.forEach((proj, i) => ART[proj.id].forEach((a, j) => {
      if (a.far || (mob && j)) return;
      if (!j) covers.push(list.length);
      list.push({ i, a, cover: !j });
    }));
    // Tramo que solo se ve lejos: la secuencia se repite y aquí sí entra la imagen pequeña
    tail = mob ? 7 : 10;
    const loop = P.flatMap((proj, i) => ART[proj.id].map(a => ({ i, a, cover: false })));
    for (let n = 0; n < tail; n++) list.push({ ...loop[n % loop.length] });
    N = list.length;
    const behind = {};
    list.forEach((o, n) => {
      const g = new THREE.PlaneGeometry(1, 1, NX, NY);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
      const mesh = new THREE.Mesh(g, pieceMaterial());
      mesh.frustumCulled = false;
      mesh.userData.n = n;
      world.add(mesh);
      const depth = o.cover ? 0 : (behind[o.i] = (behind[o.i] || 0) + 1);
      pieces.push({ ...o, n, mesh, depth, ratio: SIZE[o.a.k][0] / SIZE[o.a.k][1], hover: 0, ready: false });
    });
    applyMaps();
  }

  function applyMaps() {
    for (const o of pieces) {
      const t = maps[o.a.k];
      if (t && !o.ready) { o.mesh.material.map = t; o.ready = true; }
      o.mesh.visible = o.ready;
    }
    dirty = true;
  }

  // Recorte tipo object-fit: cover para la proporción que tenga la pieza en este instante
  function crop(o, ratio) {
    const img = o.mesh.material.map.image, iw = img.width, ih = img.height;
    let w = iw, h = iw / ratio;
    if (h > ih) { h = ih; w = ih * ratio; }
    const x = (iw - w) / 2, y = (ih - h) / 2;
    o.mesh.material.userData.win.value.set(x / iw, 1 - (y + h) / ih, w / iw, h / ih);
  }

  /* ---------- curva: una hélice que se abre hasta ser un anillo ---------- */
  const SAMPLES = 900, T0 = -3.4 * Math.PI, T1 = 4.6 * Math.PI;
  const len = new Float32Array(SAMPLES + 1);
  let helix, ring, ph, gap, ringH;
  const mids = []; // centro de cada pieza a lo largo de la cinta
  const cur = {};

  function setCurves() {
    const mob = small();
    ph = mob ? W * .36 : Math.min(W * .225, H * .4); // alto de la cinta
    gap = ph * .035;
    helix = { rx: mob ? W * .92 : W * .62, z0: -.5 * D, rz: .84 * D, x: 0, y0: mob ? -.03 * H : -.015 * H, k: .125 * H, s: mob ? .9 * H : 1.0 * H, e: .5 * H };
    ring = { rx: mob ? W * .66 : W * .43, z0: -.62 * D, rz: .52 * D, x: 0, y0: -.27 * H, k: 0, s: .74 * H, e: 0 };
    Object.assign(cur, ring); measure();
    const i0 = Math.round((0 - T0) / (T1 - T0) * SAMPLES), i1 = Math.round((2 * Math.PI - T0) / (T1 - T0) * SAMPLES);
    ringH = (len[i1] - len[i0]) / pieces.reduce((s, o) => s + o.ratio + .06, 0);
  }
  function at(th, out) {
    const c = Math.cos(th), under = Math.max(0, -Math.PI * 1.05 - th);
    out[0] = -cur.rx * Math.sin(th) - cur.x * under;
    out[1] = cur.y0 + cur.k * th + cur.s * (1 - c) / 2 - cur.e * under;
    out[2] = cur.z0 + cur.rz * c;
    return out;
  }
  const A = [0, 0, 0], B = [0, 0, 0];
  function measure() {
    at(T0, A); len[0] = 0;
    for (let i = 1; i <= SAMPLES; i++) {
      at(T0 + (T1 - T0) * i / SAMPLES, B);
      len[i] = len[i - 1] + Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      A[0] = B[0]; A[1] = B[1]; A[2] = B[2];
    }
    const f = -T0 / (T1 - T0) * SAMPLES, i = Math.floor(f);
    const zero = lerp(len[i], len[i + 1], f - i); // s = 0 queda en el frente
    for (let j = 0; j <= SAMPLES; j++) len[j] -= zero;
  }
  function theta(s) {
    let a = 0, b = SAMPLES;
    if (s <= len[0]) return T0; if (s >= len[b]) return T1;
    while (b - a > 1) { const m = (a + b) >> 1; if (len[m] > s) b = m; else a = m; }
    return T0 + (T1 - T0) * (a + (s - len[a]) / (len[b] - len[a])) / SAMPLES;
  }

  function layout(h, g) {
    let s = 0;
    pieces.forEach((o, n) => { mids[n] = s + o.ratio * h / 2; s += o.ratio * h + g; });
    return s / N;
  }
  const along = (f, avg) => {
    if (f <= 0) return mids[0] + f * avg;
    if (f >= N - 1) return mids[N - 1] + (f - N + 1) * avg;
    const k = Math.floor(f);
    return lerp(mids[k], mids[k + 1], f - k);
  };

  // Qué pieza está al frente. Cada portada frena un poco al llegar al centro.
  let lead = 10;
  function front(p) {
    if (p < FIRST) return -lead * Math.pow(1 - ramp(p, .02, FIRST), 1.5);
    const q = ramp(p, FIRST, LAST) * (covers.length - 1), k = Math.min(covers.length - 2, Math.floor(q)), f = q - k;
    const e = f - .72 * Math.sin(2 * Math.PI * f) / (2 * Math.PI);
    return lerp(covers[k], covers[k + 1], e) + smooth(p, LAST, .98) * 2.4;
  }

  /* ---------- posiciones de aterrizaje, medidas en el HTML ---------- */
  let slots = [];
  function measureSlots() {
    const base = index.getBoundingClientRect();
    slots = P.map((_, i) => {
      const el = index.querySelector(`[data-p="${i}"] .ix-img`), r = el.getBoundingClientRect();
      return r.width ? { x: r.left - base.left + (base.left - stage.getBoundingClientRect().left) + r.width / 2, y: r.top - base.top + r.height / 2, w: r.width, h: r.height } : null;
    });
  }

  /* ---------- dibujo ---------- */
  let bend = 0, active = -1, hovered = null;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, inside: false, moved: false };

  function drawRibbon() {
    const m = smooth(p, .645, .775), f = front(p);
    for (const k in helix) cur[k] = lerp(helix[k], ring[k], m);
    // la cola entra por la esquina inferior izquierda; luego sube y deja libre el texto
    const up = smooth(p, .11, .21) * (1 - m);
    cur.e -= helix.e * 1.1 * up; cur.x += W * .75 * up;
    cur.rz *= 1 + Math.abs(bend) * .05;
    measure();
    const h = lerp(ph, ringH, m), avg = layout(h, lerp(gap, ringH * .06, m)), here = along(f, avg);
    const far = cur.z0 - cur.rz, near = Math.min(cur.z0 + cur.rz, 0);
    const c = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];

    for (const o of pieces) {
      if (!o.ready) continue;
      const slot = slots[o.i];
      const delay = o.cover ? .03 + .006 * o.i : 0;
      const t = inOut(ramp(p, .795 + delay, .895 + delay));
      const w = o.ratio * h, mid = here - mids[o.n], pos = o.mesh.geometry.attributes.position, col = o.mesh.geometry.attributes.color;
      // destino plano: la portada sube con el scroll y la pieza la acompaña
      const sw = slot ? slot.w * (o.cover ? 1 : .97) : 0, sh = slot ? slot.h * (o.cover ? 1 : .97) : 0;
      const sx = slot ? slot.x - W / 2 : 0, sy = slot ? H / 2 - (slot.y + (1 - p) * travel) : -H, sz = -3 * o.depth;
      const hov = o.hover * (1 - t);
      let k = 0;
      const cols = [];
      for (let i = 0; i <= NX; i++) {
        const th = theta(mid + (.5 - i / NX) * w);
        at(th, c); at(th - .002, a); at(th + .002, b);
        let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z);
        x /= l; y /= l; z /= l;                                   // tangente
        l = Math.sqrt(1 - y * y) || 1;
        const ux = -y * x / l, uy = (1 - y * y) / l, uz = -y * z / l; // alto de la cinta
        const nx = y * uz - z * uy, ny = z * ux - x * uz, nz = x * uy - y * ux;
        const shade = lerp(.3, 1, smooth(c[2], far, lerp(far, near, .8)));
        cols.push(c[0], c[1], c[2], ux, uy, uz, nx, ny, nz, shade);
      }
      for (let j = 0; j <= NY; j++) {
        const v = .5 - j / NY, curl = bend * h * .55 * (v * v * 4);
        for (let i = 0; i <= NX; i++, k++) {
          const q = i * 10;
          let x = cols[q] + cols[q + 3] * v * h + cols[q + 6] * curl;
          let y = cols[q + 1] + cols[q + 4] * v * h + cols[q + 7] * curl;
          let z = cols[q + 2] + cols[q + 5] * v * h + cols[q + 8] * curl;
          if (hov) { x -= x * .07 * hov; y -= y * .07 * hov; z += (D - z) * .07 * hov; }
          if (t) { x = lerp(x, sx + (i / NX - .5) * sw, t); y = lerp(y, sy + v * sh, t); z = lerp(z, sz, t); }
          pos.setXYZ(k, x, y, z);
          const s = lerp(cols[q + 9], 1, t);
          col.setXYZ(k, s, s, s);
        }
      }
      pos.needsUpdate = col.needsUpdate = true;
      o.mesh.geometry.boundingSphere = null;
      crop(o, slot ? lerp(w, sw, t) / lerp(h, sh, t) : o.ratio);
      o.mesh.visible = !(t >= 1 && !slot);
    }

    // etiqueta con el proyecto que está al frente
    let best = 0;
    for (let n = 0; n < pieces.length - tail; n++) if (Math.abs(n - f) < Math.abs(best - f)) best = n;
    label(pieces[best] ? pieces[best].i : 0);
  }

  function label(i, force) {
    if (i === active && !force) return;
    active = i;
    const [n, t, c] = now.children;
    n.textContent = `(${String(i + 1).padStart(2, '0')})`;
    t.textContent = P[i].n;
    c.textContent = tx(P[i].cat);
    now.classList.remove('swap'); void now.offsetWidth; now.classList.add('swap');
  }

  // El índice HTML se enciende según p, también cuando el escenario ya no está en pantalla
  function showIndex() {
    root.style.setProperty('--txt', ramp(p, .9, .985));
    root.style.setProperty('--img', p >= .999 ? 1 : ramp(p, .985, .998));
    root.classList.toggle('flying', p < .985);
  }

  function draw(time) {
    const land = smooth(p, .8, .93);
    // cámara: máximo 3°, y recta antes del relevo
    const tilt = 3 * Math.PI / 180 * (1 - land);
    world.rotation.set(pointer.y * tilt * .7, pointer.x * tilt, 0);

    // foto
    const back = smooth(p, 0, .15), pz = -.9 * D - back * .5 * D;
    const mob = small(), ph = H * (mob ? 1.22 : 1.36), pwid = ph * 1400 / 1078, k = (D + .9 * D) / D;
    photo.scale.set(pwid * k, ph * k, 1);
    photo.position.set(((mob ? .44 : .285) * W - .354 * pwid + pwid / 2 - W / 2) * k, (H / 2 - ((mob ? .85 : .94) * H - .815 * ph + ph / 2)) * k, pz);
    photo.material.uniforms.on.value = reveal.light;
    photo.material.uniforms.dim.value = lerp(1, .22, back) * (1 - smooth(p, .3, .6));
    photo.visible = p < .6;

    // nombre: dos líneas en direcciones opuestas
    const l1 = W * (.05 * smooth(p, 0, .15) + .06 * ramp(p, .15, .62) + 1.25 * Math.pow(ramp(p, .6, .72), 2));
    const l2 = -W * ((mob ? .3 : .4) * smooth(p, 0, .15) + .06 * ramp(p, .15, .62) + 1.35 * Math.pow(ramp(p, .6, .72), 2));
    for (const o of letters) {
      const n = o.row * 4 + o.i, r = clamp(reveal.name * 16 / 8 - n / 8), e = 1 - Math.pow(1 - r, 3);
      o.mesh.position.set(o.x + (o.row ? l2 : l1), o.y, 0);
      o.mesh.material.uniforms.blur.value = 1 - e;
      o.mesh.material.uniforms.a.value = Math.min(1, r * 1.6);
      o.mesh.visible = r > 0 && p < .73;
    }

    // estrella
    const on = smooth(p, .61, .74) * (1 - smooth(p, .86, .955));
    star.visible = !!silver && on > .002;
    if (star.visible) {
      const size = (mob ? Math.min(W * .9, H * .5) : H * .66) / 4.1 * (D - ring.z0) / D;
      star.scale.setScalar(size * lerp(.78, 1, smooth(p, .61, .78)));
      star.position.set(0, .045 * H, ring.z0);
      // la punta con el hueco siempre queda arriba: solo gira sobre su eje vertical
      star.rotation.set(-.08, Math.sin(time * .3 + (p - .8) * 9) * .7, 0);
      silver.envMapIntensity = 1.25 * on; key.intensity = 2.2 * on;
      silver.color.setScalar(.93 * on); // sin luz, la estrella es negra sobre negro
    }

    drawRibbon();

    // capa HTML
    const start = reveal.name >= 1 ? 1 : ramp(reveal.name, .75, 1);
    topEl.style.opacity = start * (1 - ramp(p, .02, .08));
    subEl.style.opacity = start * (1 - ramp(p, .02, .08));
    skip.style.opacity = start * (1 - ramp(p, .7, .76));
    skip.style.visibility = p > .76 ? 'hidden' : '';
    now.style.opacity = ramp(p, .18, .205) * (1 - ramp(p, .65, .68));
    showIndex();
    renderer.render(scene, camera);
  }

  /* ---------- tamaño ---------- */
  let wasSmall = null;
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    D = H / 2 / Math.tan(FOV * Math.PI / 360);
    travel = intro.offsetHeight - H;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small() ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.z = D; camera.updateProjectionMatrix();
    if (wasSmall !== small()) { wasSmall = small(); buildRibbon(); }
    setCurves();
    // cuántas piezas de recorrido necesita la cabeza de la cinta para empezar fuera de cuadro
    Object.assign(cur, helix); measure();
    lead = -len[Math.round((-2.05 * Math.PI - T0) / (T1 - T0) * SAMPLES)] / layout(ph, gap);
    buildName();
    measureSlots();
    dirty = true;
  }

  /* ---------- puntero ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    if (p > .8 || p < .03) return null;
    const r = stage.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pieces.filter(o => o.mesh.visible).map(o => o.mesh), false)[0];
    return hit ? pieces[hit.object.userData.n] : null;
  }
  function screenRect(o) {
    const v = new THREE.Vector3(), a = o.mesh.geometry.attributes.position, r = stage.getBoundingClientRect();
    let l = 1e9, t = 1e9, R = -1e9, b = -1e9;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(o.mesh.matrixWorld).project(camera);
      const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height;
      l = Math.min(l, x); R = Math.max(R, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    return { left: l, top: t, right: R, bottom: b, width: R - l, height: b - t };
  }
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  addEventListener('pointermove', e => {
    if (!fine.matches || e.pointerType === 'touch') return;
    pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1;
    pointer.px = e.clientX; pointer.py = e.clientY;
    pointer.inside = stage.contains(e.target) && !e.target.closest('button,a');
    pointer.moved = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.inside = false; pointer.moved = true; });
  stage.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const o = pick(e.clientX, e.clientY);
    if (o) open(o.i, { rect: () => screenRect(o) });
  });

  /* ---------- progreso y reloj compartido ---------- */
  const trigger = ScrollTrigger.create({
    trigger: intro, start: 'top top', end: () => '+=' + (intro.offsetHeight - stage.offsetHeight), invalidateOnRefresh: true,
    onUpdate: s => { p = s.progress; dirty = true; showIndex(); },
    onRefresh: s => { p = s.progress; dirty = true; showIndex(); }
  });
  let last = -1, lastP = 0;
  const tick = (time, dt) => {
    if (dead) return;
    const seen = scrollY < travel + H && !dialog.open;
    const speed = clamp((p - lastP) * travel / Math.max(dt, 8) / 3.2, -1, 1); lastP = p;
    const k = 1 - Math.exp(-dt / 130), b0 = bend;
    bend += ((p < .8 ? speed : 0) - bend) * k;
    if (Math.abs(bend) < .0015) bend = 0;
    if (!seen) return;
    if (bend !== b0) dirty = true;
    if (Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > .001 && p < .93) {
      pointer.x += (pointer.tx - pointer.x) * k * .6; pointer.y += (pointer.ty - pointer.y) * k * .6; dirty = true;
    }
    if (fine.matches && (pointer.moved || p !== last)) {
      pointer.moved = false;
      hovered = pointer.inside ? pick(pointer.px, pointer.py) : null;
      stage.classList.toggle('hot', !!hovered);
      tip.classList.toggle('on3d', !!hovered);
    }
    for (const o of pieces) {
      const h = o === hovered ? 1 : 0;
      if (Math.abs(h - o.hover) > .002) { o.hover += (h - o.hover) * k * 1.3; dirty = true; } else o.hover = h;
    }
    if (star.visible) dirty = true;
    last = p;
    if (dirty) { dirty = false; draw(time); }
  };

  /* ---------- arranque ---------- */
  photo.material.uniforms.map.value = await load(src('08220145'));
  resize();
  ScrollTrigger.refresh();
  p = trigger.progress;
  gsap.ticker.add(tick);

  const upd = { onUpdate: () => { dirty = true; } };
  gsap.timeline().to(reveal, { light: 1, duration: 1.5, ease: 'power2.inOut', ...upd }, .05)
    .to(reveal, { name: 1, duration: 1.3, ease: 'none', ...upd }, .3);

  // Las portadas primero; el resto llega mientras se lee el nombre
  const all = P.flatMap(q => ART[q.id].map((a, j) => ({ ...a, j }))).sort((a, b) => a.j - b.j);
  const loaded = Promise.all([starReady, ...all.map(async a => {
    try { maps[a.k] = await load(a.k === 'rotaria' ? await rotaria : src(a.k)); if (!dead) applyMaps(); } catch (e) { /* una imagen menos no detiene la cinta */ }
  })]);

  let rt;
  const relayout = () => { clearTimeout(rt); rt = setTimeout(() => { resize(); ScrollTrigger.refresh(); }, 120); };
  let vw = innerWidth, vh = stage.clientHeight;
  new ResizeObserver(() => { // la barra del móvil no cambia 100svh, así que no provoca saltos
    if (innerWidth === vw && stage.clientHeight === vh) return;
    vw = innerWidth; vh = stage.clientHeight; relayout();
  }).observe(stage);
  addEventListener('arot:lang', () => { measureSlots(); label(Math.max(0, active), true); ScrollTrigger.refresh(); dirty = true; });
  addEventListener('arot:layout', () => { measureSlots(); ScrollTrigger.refresh(); dirty = true; });
  document.fonts.ready.then(() => { measureSlots(); dirty = true; });

  const destroy = () => { dead = true; gsap.ticker.remove(tick); trigger.kill(); renderer.dispose(); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); destroy(); fallback('se perdió el contexto WebGL'); ScrollTrigger.refresh(); });
  return window.AROT.intro = { destroy, loaded, get p() { return p; }, get travel() { return travel; }, stats: renderer.info };
}
