/* Three.js: сцена hero (виклична панель) і сцена продуктів (3 моделі).
   Збирається в js/hero3d.bundle.js (див. README, «Як перезібрати 3D»), тому працює з file:// і офлайн.
   Якщо WebGL недоступний або увімкнено prefers-reduced-motion — показується статичне фото. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as models from './models.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function showFallback(stage) {
  if (!stage) return;
  stage.classList.add('is-fallback');
  stage.querySelectorAll('[data-fallback]').forEach((el) => el.removeAttribute('hidden'));
  const c = stage.querySelector('canvas');
  if (c) c.hidden = true;
  document.documentElement.classList.add('no-3d');
}

function init() {
  const heroStage = document.querySelector('[data-hero-stage]');
  const prodStage = document.querySelector('[data-product-stage]');
  if (!heroStage && !prodStage) return;

  if (reduce) { showFallback(heroStage); showFallback(prodStage); return; }

  // Мобільні / сенсорні: легший рендер (без згладжування й тіней, DPR ≤ 1.5). Під час взаємодії (свайп, скрол,
  // перехід моделей) — повна частота кадрів; у спокої (2,5 с без дій) рендер зупиняється.
  const mobile = window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;
  const dpr = () => Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const IDLE_MS = 2500;
  const stages = [];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let raf = 0, lastActivity = performance.now();
  const kick = () => { lastActivity = performance.now(); if (!raf) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  window.addEventListener('touchstart', kick, { passive: true });
  function frame(now) {
    raf = 0;
    if (document.hidden) return;                                   // у фоновій вкладці не малюємо
    if (mobile && now - lastActivity > IDLE_MS) return;            // нерухома сцена — зупиняємось (лише в спокої)
    pointer.sx += (pointer.x - pointer.sx) * 0.06;   // єдине місце згладжування курсора
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    const t = now / 1000;
    let any = false;
    for (const s of stages) if (s.visible) { s.render(t); any = true; }
    if (any) raf = requestAnimationFrame(frame);
  }

  function createRenderer(canvas) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: mobile ? 'default' : 'high-performance' });
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = !mobile;
    r.shadowMap.type = THREE.PCFShadowMap;
    return r;
  }
  function envFor(renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return tex;
  }
  function addLights(scene, shadowZ) {
    const accent = models.accentHex();
    const key = new THREE.DirectionalLight('#fff1dc', 3.2);
    key.position.set(-3.5, 4.5, 6);
    key.castShadow = !mobile;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 7;
    key.shadow.bias = -0.0004;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
    const rimA = new THREE.DirectionalLight(models.rimHex(), 3.2); rimA.position.set(5, 1.5, -2.5);
    const rimB = new THREE.DirectionalLight(accent, 2.2); rimB.position.set(-5, -1.5, -2);
    scene.add(key, rimA, rimB);
    if (mobile) return;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.5 }));
    wall.position.z = shadowZ; wall.receiveShadow = true;
    scene.add(wall);
  }
  function watchSize(canvas, renderer, camera, fit) {
    const host = canvas.parentElement;
    let pw = 0, ph = 0;
    const apply = () => {
      const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
      if (w === pw && h === ph) return;     // розмір не змінився — нічого не перераховуємо
      pw = w; ph = h;
      renderer.setPixelRatio(dpr());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      fit(camera, w / h);
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(() => { apply(); kick(); }).observe(host);
    apply();
  }
  const fitDistance = (camera, aspect, needH, needW) => {
    const t = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max(needH / 2 / t, needW / 2 / (t * aspect));
  };

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    kick();
  }, { passive: true });

  /* ----- Hero ----- */
  if (heroStage && !heroStage.classList.contains('is-fallback')) {
    try {
      const canvas = heroStage.querySelector('canvas');
      const renderer = createRenderer(canvas);
      const scene = new THREE.Scene();
      scene.environment = envFor(renderer);
      scene.environmentIntensity = 1.0;
      addLights(scene, -0.9);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
      const panel = models.buildPanel('hero');
      scene.add(panel.group);
      // Габарити моделі (до масштабу/повороту) — від них рахуємо відстань камери, а не «на око»
      const box = new THREE.Box3().setFromObject(panel.group);
      const size = box.getSize(new THREE.Vector3());
      const MARGIN = 1.19;                 // запас ≥ 8% зверху й знизу (1 / (1 - 2·0.08) ≈ 1.19)
      const ZOOM_MARGIN = 1.07;            // найближча позиція на десктопі: ≥ 3% запасу з кожного боку
      const maxYaw = mobile ? 0.3 : 1.3;   // мобільні: поворот у спокої ≤ 15°, запас на вступну анімацію
      const wRot = (yaw) => size.x * Math.cos(yaw) + size.z * Math.sin(yaw);
      let baseZ = 12, minZ = 10;
      const distFor = (cam, a, k) => fitDistance(cam, a, size.y * k, wRot(maxYaw) * k) + size.z / 2;
      watchSize(canvas, renderer, camera, (cam, a) => {
        baseZ = distFor(cam, a, MARGIN);
        minZ = Math.min(baseZ, distFor(cam, a, ZOOM_MARGIN));
      });
      const heroEl = document.querySelector('[data-hero]');
      let heroH = heroEl ? heroEl.offsetHeight : window.innerHeight;
      window.addEventListener('resize', () => { heroH = heroEl ? heroEl.offsetHeight : window.innerHeight; });
      const st = { p: 0, born: performance.now() / 1000, visible: true };
      const onScroll = () => {
        st.p = clamp(window.scrollY / heroH, 0, 1.2);
        st.visible = st.p < 1.02;
        if (st.visible) kick();
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      const stage = {
        get visible() { return st.visible; },
        render(t) {
          const intro = clamp((t - st.born) / 1.6, 0, 1);
          const e = 1 - Math.pow(1 - intro, 3);
          const p = Math.min(st.p, 1);
          panel.update(t);
          panel.group.position.y = Math.sin(t * 0.9) * 0.07 - (mobile ? 0 : p * 0.3);
          panel.group.rotation.y = (1 - e) * -1.1 * (mobile ? 0.2 : 1) + Math.sin(t * 0.5) * 0.08 + pointer.sx * (mobile ? 0.05 : 0.3) + p * (mobile ? 0.1 : 0.9);
          panel.group.rotation.x = pointer.sy * 0.1 + Math.sin(t * 0.7) * 0.015;
          panel.group.scale.setScalar(0.88 + 0.12 * e);
          // мобільні — жодного наближення; десктоп — наближення, але не ближче за minZ (модель не обрізається)
          camera.position.set(0, 0.05, mobile ? baseZ : Math.max(minZ, baseZ * (1 - p * 0.18)));
          camera.lookAt(0, 0, 0);
          renderer.render(scene, camera);
          if (!heroStage.classList.contains('is-ready')) heroStage.classList.add('is-ready');
        },
      };
      stages.push(stage);
      stage.render(performance.now() / 1000);   // перший кадр одразу (прапорець is-ready)
      kick();
    } catch (e) {
      console.warn('[3D] hero: WebGL недоступний', e);
      showFallback(heroStage); showFallback(prodStage);
    }
  }

  /* ----- Продукти ----- */
  if (prodStage && !prodStage.classList.contains('is-fallback')) {
    try {
      const canvas = prodStage.querySelector('canvas');
      const renderer = createRenderer(canvas);
      const scene = new THREE.Scene();
      scene.environment = envFor(renderer);
      scene.environmentIntensity = 1.0;
      addLights(scene, -1.1);
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
      let baseZ = 14;
      watchSize(canvas, renderer, camera, (cam, a) => { baseZ = fitDistance(cam, a, 4.6, 3.4); });
      const audio = models.buildPanel('audio');
      const video = models.buildPanel('video', { screenText: 'Квартира 7' });
      const monitor = models.buildMonitor();
      monitor.base = 1.3;
      const items = [audio, video, monitor];
      items.forEach((m) => scene.add(m.group));
      // Усі шейдери, геометрії й текстури готуємо наперед, щоб перемикання моделі під час свайпу нічого не компілювало
      const warm = () => {
        items.forEach((m) => m.update(0, 0));
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        renderer.clear();
      };
      const runWarm = () => { try { warm(); } catch (e) { /* не критично */ } };
      if (window.requestIdleCallback) window.requestIdleCallback(runWarm, { timeout: 1500 }); else setTimeout(runWarm, 600);
      const st = { target: 0, pos: 0, visible: false };
      document.addEventListener('product:progress', (e) => { st.target = e.detail.value; kick(); });
      new IntersectionObserver(([en]) => { st.visible = en.isIntersecting; kick(); }, { rootMargin: '80px' }).observe(prodStage);
      let last = 0;
      stages.push({
        get visible() { return st.visible; },
        render(t) {
          const dt = Math.min(0.05, t - last || 0.016); last = t;
          st.pos += (st.target - st.pos) * (1 - Math.exp(-dt * 5));
          items.forEach((m, i) => {
            const d = i - st.pos;
            const near = Math.abs(d) < 1.5;
            // Групу НЕ ховаємо: точкові світла в невидимих групах випадають зі сцени, кількість світел міняється
            // і Three.js перекомпілює всі шейдери просто посеред свайпу. Далекі моделі лишаються за межами кадру.
            m.group.position.x = d * 5.2 + (near ? 0 : Math.sign(d) * 30);
            if (!near) return;
            m.update(t);
            m.group.position.set(d * 5.2, Math.sin(t * 0.9 + i) * 0.07, -Math.abs(d) * 1.5);
            m.group.rotation.y = -d * 1.1 + Math.sin(t * 0.5 + i) * 0.1 + pointer.sx * 0.25;
            m.group.rotation.x = Math.sin(t * 0.6 + i) * 0.02;
            m.group.scale.setScalar((m.base || 1) * (1 - Math.min(1, Math.abs(d)) * 0.25));
          });
          camera.position.set(0, 0.05, baseZ);
          camera.lookAt(0, 0, 0);
          renderer.render(scene, camera);
        },
      });
    } catch (e) {
      console.warn('[3D] продукти: WebGL недоступний', e);
      showFallback(prodStage);
    }
  }
  window.__stage3d = true;
}

const fontsReady = (document.fonts && document.fonts.load)
  ? Promise.race([document.fonts.load('700 64px Manrope'), new Promise((r) => setTimeout(r, 1200))])
  : Promise.resolve();
fontsReady.catch(() => {}).then(() => {
  try { init(); } catch (e) {
    console.warn('[3D] помилка ініціалізації', e);
    showFallback(document.querySelector('[data-hero-stage]'));
    showFallback(document.querySelector('[data-product-stage]'));
  }
});
