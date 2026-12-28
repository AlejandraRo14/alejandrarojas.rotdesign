/* Carga las librerías y arranca la intro. Si algo falla, queda la portada estática. */
// La misma ?v= de index.html pasa a los demás módulos
const v = new URL(import.meta.url).search;
const root = document.documentElement;
const fallback = why => {
  if (!root.classList.contains('intro-on')) return;
  root.classList.remove('intro-on', 'flying');
  console.info('Intro 3D desactivada:', why);
};

if (root.classList.contains('intro-on')) {
  let late = false;
  const timer = setTimeout(() => { late = true; fallback('la carga tardó demasiado'); }, 9000);
  try {
    const [THREE, { gsap }, { ScrollTrigger }, { default: Lenis }, { GLTFLoader }, { createIntro }, { createBook, createContactStar }] = await Promise.all([
      import('three'), import('gsap'), import('gsap/ScrollTrigger'), import('lenis'),
      import('three/addons/loaders/GLTFLoader.js'), import('./intro.js' + v), import('./sections.js' + v)
    ]);
    if (!late) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });

      // Un solo reloj: GSAP mueve Lenis y Lenis avisa a ScrollTrigger
      const lenis = new Lenis({ autoRaf: false, anchors: { duration: 1.4 }, lerp: 0.11 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);

      const dialog = document.getElementById('dlg');
      if (dialog.open) lenis.stop();
      addEventListener('arot:open', () => lenis.stop());
      addEventListener('arot:close', () => lenis.start());

      const intro = await createIntro({ THREE, GLTFLoader, gsap, ScrollTrigger, lenis, fallback });
      clearTimeout(timer);
      if (late) intro.destroy();
      createBook({ gsap, ScrollTrigger, lenis });
      ScrollTrigger.refresh();
      createContactStar({ THREE, GLTFLoader, gsap }).catch(() => { /* queda la estrella plana */ });
      // el libro cambia el alto de la página: un enlace directo a una sección se corrige aquí
      const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      lenis.resize();
      if (goal && goal.id !== 'top') lenis.scrollTo(goal, { immediate: true, force: true });
      document.getElementById('skip').onclick = () => lenis.scrollTo('#projects', { duration: 1.2 });
    }
  } catch (e) {
    clearTimeout(timer);
    fallback(e && e.message);
  }
}
