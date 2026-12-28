/* El libro de proyectos y la estrella de contacto */
import { loadStar } from './star.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* El scroll vertical pasa las páginas en horizontal */
export function createBook({ gsap, ScrollTrigger, lenis }) {
  const book = document.getElementById('book'), track = document.getElementById('track');
  const mm = gsap.matchMedia();
  mm.add('(min-width:901px)', () => {
    book.classList.add('book-on');
    let trigger;
    const paint = q => {
      const pages = track.children, n = pages.length, pos = q * (n - 1);
      for (let i = 0; i < n; i++) {
        const s = pages[i], d = clamp(i - pos, -1, 1), a = Math.abs(d), b = s.querySelector('.sp-b');
        s.style.visibility = a >= .999 && i !== Math.round(pos) ? 'hidden' : '';
        if (s.style.visibility) continue;
        // cada página gira sobre el borde que comparte con la vecina: el lomo
        s.style.transformOrigin = d < 0 ? '100% 50%' : '0% 50%';
        s.style.transform = `translateX(${(d * 100).toFixed(3)}%) rotateY(${(-d * 16).toFixed(3)}deg)`;
        const blur = Math.round(Math.max(0, a - .12) * 14) / 2;
        s.style.filter = blur ? `blur(${blur}px)` : '';
        b.style.transform = `translateX(${(d * 14).toFixed(2)}vw)`;
      }
    };
    trigger = ScrollTrigger.create({
      trigger: book, start: 'top top', end: 'bottom bottom',
      onUpdate: t => paint(t.progress), onRefresh: t => paint(t.progress)
    });
    // con teclado: la página enfocada se abre
    const focus = e => {
      const i = [...track.children].indexOf(e.target.closest('.spread'));
      if (i < 0 || !e.target.matches(':focus-visible')) return;
      lenis.scrollTo(trigger.start + (trigger.end - trigger.start) * i / (track.children.length - 1), { immediate: true, force: true });
      paint(i / (track.children.length - 1));
    };
    // una página oculta no recibe foco: se muestran al usar Tab
    const tab = e => { if (e.key === 'Tab') for (const s of track.children) s.style.visibility = ''; };
    const lang = () => paint(trigger.progress);
    track.addEventListener('focusin', focus); addEventListener('keydown', tab, true); addEventListener('arot:lang', lang);
    return () => {
      trigger.kill(); book.classList.remove('book-on');
      track.removeEventListener('focusin', focus); removeEventListener('keydown', tab, true); removeEventListener('arot:lang', lang);
      for (const s of track.children) { s.removeAttribute('style'); s.querySelector('.sp-b').removeAttribute('style'); }
    };
  });
}

/* La estrella sigue al cursor con retraso, detrás del título */
export async function createContactStar({ THREE, GLTFLoader, gsap }) {
  const box = document.getElementById('contact'), canvas = document.getElementById('gl2');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100), pivot = new THREE.Group();
  camera.position.z = 10; scene.add(pivot);
  const { object, material } = await loadStar({ THREE, GLTFLoader, renderer });
  // luz contenida para que el texto blanco siempre se lea encima
  pivot.add(object);
  let w = 1, h = 1, on = false, x = 0, y = 0, tx = 0, ty = 0;
  const size = () => {
    w = box.clientWidth; h = box.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    material.color.setScalar(w < 900 ? .2 : .32);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(box); size();
  new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; }).observe(box);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
  }, { passive: true });
  gsap.ticker.add((time, dt) => {
    if (!on || document.getElementById('dlg').open) return;
    const k = 1 - Math.exp(-dt / 520);
    x += (tx - x) * k; y += (ty - y) * k;
    const vh = 2 * 10 * Math.tan(16 * Math.PI / 180), vw = vh * w / h, s = Math.min(vh * .86, vw * 1.05) / 4.1;
    pivot.scale.setScalar(s);
    pivot.position.set(x * vw * .17, .06 * vh - y * vh * .12, 0);
    // la punta con el hueco siempre queda arriba
    pivot.rotation.set(y * .35, x * .55 + Math.sin(time * .25) * .35, 0);
    renderer.render(scene, camera);
  });
  canvas.addEventListener('webglcontextlost', () => box.classList.remove('star-on'));
  box.classList.add('star-on');
}
