/* Процедурні 3D-моделі: викличні панелі, монітор квартири, брелок.
   Усі розміри — умовні одиниці сцени. Колір акценту береться з CSS-змінної --accent. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* Перетворює CSS-змінну (hex, rgb, color-mix…) на '#rrggbb' через canvas. */
function cssColor(name, fallback) {
  try {
    const probe = document.createElement('span');
    probe.style.color = `var(${name}, ${fallback})`;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.parentNode.removeChild(probe);
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillStyle = resolved; g.fillRect(0, 0, 1, 1);
    const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
    return '#' + [r, gg, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  } catch (e) { return fallback; }
}
export const accentHex = () => cssColor('--accent', '#FF8A00');
export const accentInkHex = () => cssColor('--accent-ink', '#14110E');
export const rimHex = () => cssColor('--rim-light', '#FFC27A');

const FONT = '"Manrope", "Segoe UI", Arial, sans-serif';

function labelTexture(text, { size = 128, color = '#ECE8E2', weight = 700, px = 64 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.font = `${weight} ${px}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* Екран на canvas-текстурі. draw(ctx, t, W, H) викликається з update(). */
function makeScreen(w, h, px, draw) {
  const W = px, H = Math.round(px * h / w);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  let last = -1;
  return {
    mesh,
    update(t, every = 0.08) {
      if (t - last < every) return;
      last = t;
      draw(ctx, t, W, H);
      tex.needsUpdate = true;
    },
  };
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawCallScreen(accent, flat) {
  const ink = accentInkHex();
  return (g, t, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#141820'); bg.addColorStop(1, '#06070a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a39b92';
    g.font = `600 ${H * 0.1}px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(flat, W / 2, H * 0.17);
    const pulse = (t * 0.9) % 1;
    for (let i = 0; i < 3; i++) {
      const k = (pulse + i / 3) % 1;
      g.strokeStyle = accent; g.globalAlpha = (1 - k) * 0.55; g.lineWidth = 3;
      g.beginPath(); g.arc(W / 2, H * 0.52, H * (0.12 + k * 0.2), 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.beginPath(); g.arc(W / 2, H * 0.52, H * 0.11, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink;
    g.save(); g.translate(W / 2, H * 0.52); g.rotate(-0.6);
    rrect(g, -H * 0.045, -H * 0.075, H * 0.09, H * 0.15, H * 0.03); g.fill();
    g.restore();
    const dots = '.'.repeat(1 + Math.floor(t * 2.2) % 3);
    g.fillStyle = '#F2EEE8';
    g.font = `700 ${H * 0.095}px ${FONT}`;
    g.fillText('Дзвінок' + dots, W / 2, H * 0.87);
  };
}

function drawEntranceScreen(accent) {
  const ink = accentInkHex();
  return (g, t, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a3946'); bg.addColorStop(0.6, '#151d26'); bg.addColorStop(1, '#07090c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // фасад
    g.fillStyle = '#10161d'; g.fillRect(W * 0.08, H * 0.2, W * 0.84, H * 0.8);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
      if (c === 3 && r === 2) continue;
      const on = ((r * 7 + c) * 37 % 5) < 2;
      g.fillStyle = on ? 'rgba(255, 224, 140, .75)' : 'rgba(170, 150, 130, .16)';
      g.fillRect(W * (0.12 + c * 0.115), H * (0.27 + r * 0.19), W * 0.07, H * 0.12);
    }
    // двері
    g.fillStyle = '#1b242d'; g.fillRect(W * 0.43, H * 0.66, W * 0.14, H * 0.34);
    g.fillStyle = 'rgba(255,224,140,.35)'; g.fillRect(W * 0.445, H * 0.69, W * 0.11, H * 0.31);
    // силует відвідувача
    g.fillStyle = '#050607';
    g.beginPath(); g.arc(W * 0.5, H * 0.66, H * 0.045, 0, Math.PI * 2); g.fill();
    rrect(g, W * 0.465, H * 0.7, W * 0.07, H * 0.3, H * 0.03); g.fill();
    // лінії розгортки
    g.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    // верхня панель
    g.fillStyle = '#F2EEE8'; g.font = `700 ${H * 0.065}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('Під’їзд 1', W * 0.05, H * 0.09);
    const blink = Math.floor(t * 1.2) % 2 === 0;
    g.fillStyle = blink ? '#ff5a4d' : 'rgba(255,90,77,.25)';
    g.beginPath(); g.arc(W * 0.9, H * 0.09, H * 0.02, 0, Math.PI * 2); g.fill();
    // кнопки
    g.fillStyle = accent;
    g.beginPath(); g.arc(W * 0.38, H * 0.9, H * 0.075, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.beginPath(); g.arc(W * 0.62, H * 0.9, H * 0.075, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ink; g.lineWidth = H * 0.016; g.lineCap = 'round';
    g.beginPath(); g.arc(W * 0.38, H * 0.9, H * 0.025, 0, Math.PI * 2); g.moveTo(W * 0.38 + H * 0.025, H * 0.9); g.lineTo(W * 0.38 + H * 0.05, H * 0.9); g.stroke();
    g.strokeStyle = '#F2EEE8';
    g.beginPath(); g.moveTo(W * 0.62 - H * 0.03, H * 0.9); g.lineTo(W * 0.62 + H * 0.03, H * 0.9); g.stroke();
  };
}

/* ---------- Викличні панелі ---------- */
export function buildPanel(kind, { screenText = 'Квартира 12' } = {}) {
  const accent = accentHex();
  const group = new THREE.Group();
  const isAudio = kind === 'audio';
  const W = 1.5, H = isAudio ? 3.3 : 3.9, D = 0.32;
  const zf = D / 2 + 0.02; // площина лицьового скла

  const bodyMat = isAudio
    ? new THREE.MeshPhysicalMaterial({ color: '#a09a94', metalness: 1, roughness: 0.34, clearcoat: 0.3 })
    : new THREE.MeshPhysicalMaterial({ color: '#1d1b19', metalness: 0.9, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.14), bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  group.add(body);

  const glass = new THREE.Mesh(
    new RoundedBoxGeometry(W - 0.16, H - 0.16, 0.03, 3, 0.09),
    new THREE.MeshPhysicalMaterial({ color: '#080706', metalness: 0.25, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 })
  );
  glass.position.z = D / 2 + 0.005;
  group.add(glass);

  const steel = new THREE.MeshStandardMaterial({ color: '#8f8a84', metalness: 1, roughness: 0.35 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#262321', metalness: 0.9, roughness: 0.4 });

  // Динамік-перфорація
  const gy = isAudio ? 1.05 : 0.42;
  const gh = isAudio ? 0.85 : 0.3;
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.98, gh, 0.02, 2, 0.06), darkMetal);
  grille.position.set(0, gy, zf + 0.008);
  group.add(grille);
  const rows = isAudio ? 7 : 3, cols = 11;
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.02, 10), new THREE.MeshBasicMaterial({ color: '#000' }), rows * cols);
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * 0.078 + (r % 2 ? 0.039 : 0);
    if (Math.abs(x) > 0.46) { m4.makeScale(0, 0, 0); } else {
      m4.makeTranslation(x, gy + (r - (rows - 1) / 2) * 0.078 * (isAudio ? 1 : 1), zf + 0.02);
    }
    dots.setMatrixAt(n++, m4);
  }
  group.add(dots);

  // Камера + екран (відеопанель)
  let screen = null, lens = null;
  if (!isAudio) {
    const ly = 1.62;
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 40), darkMetal);
    housing.rotation.x = Math.PI / 2; housing.position.set(0, ly, zf + 0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 12, 48), steel);
    ring.position.set(0, ly, zf + 0.05);
    const lensGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 40),
      new THREE.MeshPhysicalMaterial({ color: '#04070a', metalness: 1, roughness: 0.02, clearcoat: 1, envMapIntensity: 2.2 })
    );
    lensGlass.position.set(0, ly, zf + 0.052);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.07, 28), new THREE.MeshBasicMaterial({ color: '#142a55' }));
    iris.position.set(0, ly, zf + 0.054);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending }));
    hl.position.set(-0.06, ly + 0.065, zf + 0.056);
    lens = new THREE.Group(); lens.add(housing, ring, lensGlass, iris, hl);
    group.add(lens);

    const sy = 0.98;
    const sf = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.68, 0.02, 2, 0.05), new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.2, metalness: 0.4 }));
    sf.position.set(0, sy, zf + 0.008);
    group.add(sf);
    screen = makeScreen(1.04, 0.58, 512, drawCallScreen(accent, screenText));
    screen.mesh.position.set(0, sy, zf + 0.02);
    group.add(screen.mesh);
  }

  // Клавіатура 3×4
  const keys = [];
  const keyMat = new THREE.MeshPhysicalMaterial({ color: '#2e2a27', metalness: 0.85, roughness: 0.35, clearcoat: 0.5 });
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const ky0 = isAudio ? 0.12 : -0.05, pitch = 0.33;
  const keyGeo = new RoundedBoxGeometry(0.28, 0.28, 0.08, 3, 0.07);
  const lblGeo = new THREE.PlaneGeometry(0.2, 0.2);
  labels.forEach((ch, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const k = new THREE.Group();
    const b = new THREE.Mesh(keyGeo, keyMat); b.castShadow = true;
    const l = new THREE.Mesh(lblGeo, new THREE.MeshBasicMaterial({ map: labelTexture(ch), transparent: true }));
    l.position.z = 0.041;
    k.add(b, l);
    k.position.set((col - 1) * 0.36, ky0 - row * pitch, zf + 0.03);
    k.userData.z0 = k.position.z;
    group.add(k); keys.push(k);
  });

  // Зчитувач ключів з LED-кільцем
  const ry = isAudio ? -1.37 : -1.55;
  const reader = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 48), darkMetal);
  reader.rotation.x = Math.PI / 2; reader.position.set(0, ry, zf + 0.015);
  group.add(reader);
  const ledMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2, roughness: 0.4 });
  const led = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 12, 64), ledMat);
  led.position.set(0, ry, zf + 0.034);
  group.add(led);
  for (const rad of [0.05, 0.095]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.007, 8, 24, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color: '#a39b92' }));
    arc.position.set(-rad * 0.3, ry, zf + 0.034);
    arc.rotation.z = -Math.PI * 0.45;
    group.add(arc);
  }
  const glow = new THREE.PointLight(accent, 0.7, 2.6, 2);
  glow.position.set(0, ry, zf + 0.5);
  group.add(glow);

  let pressAt = 0, pressIdx = 4;
  return {
    group,
    update(t) {
      ledMat.emissiveIntensity = 1.7 + 0.8 * Math.sin(t * 2.1);
      glow.intensity = 0.55 + 0.25 * Math.sin(t * 2.1);
      const cycle = Math.floor(t / 3.2);
      if (cycle !== pressAt) { pressAt = cycle; pressIdx = (pressIdx * 5 + 3) % 12; }
      const ph = (t % 3.2);
      keys.forEach((k, i) => {
        const dip = i === pressIdx && ph < 0.3 ? Math.sin((ph / 0.3) * Math.PI) * 0.035 : 0;
        k.position.z = k.userData.z0 - dip;
      });
      if (screen) screen.update(t);
    },
    height: H,
  };
}

/* ---------- Монітор відеодомофона + брелок ---------- */
export function buildMonitor() {
  const accent = accentHex();
  const group = new THREE.Group();
  const W = 2.7, H = 1.75, D = 0.14;
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(W, H, D, 5, 0.12),
    new THREE.MeshPhysicalMaterial({ color: '#ece8e2', metalness: 0.3, roughness: 0.35, clearcoat: 0.6 })
  );
  body.castShadow = true; body.receiveShadow = true;
  group.add(body);
  const zf = D / 2;
  const bezel = new THREE.Mesh(
    new RoundedBoxGeometry(W - 0.14, H - 0.14, 0.02, 3, 0.07),
    new THREE.MeshPhysicalMaterial({ color: '#080706', roughness: 0.1, metalness: 0.2, clearcoat: 1 })
  );
  bezel.position.z = zf + 0.004;
  group.add(bezel);
  const screen = makeScreen(W - 0.36, H - 0.36, 640, drawEntranceScreen(accent));
  screen.mesh.position.z = zf + 0.016;
  group.add(screen.mesh);
  // індикатор живлення
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2.5 }));
  dot.position.set(W / 2 - 0.16, -H / 2 + 0.09, zf + 0.018);
  group.add(dot);

  // Брелок-ключ
  const fob = new THREE.Group();
  const fb = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.66, 0.13, 4, 0.12),
    new THREE.MeshPhysicalMaterial({ color: '#191714', metalness: 0.8, roughness: 0.3, clearcoat: 0.8 })
  );
  fb.castShadow = true;
  const fled = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 10, 40), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2 }));
  fled.position.z = 0.067;
  const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 36), new THREE.MeshStandardMaterial({ color: '#bdb7af', metalness: 1, roughness: 0.25 }));
  ringH.position.set(0, 0.4, 0);
  fob.add(fb, fled, ringH);
  fob.position.set(W / 2 - 0.2, -H / 2 + 0.1, 0.55);
  fob.rotation.set(-0.15, -0.35, 0.25);
  group.add(fob);

  return {
    group,
    update(t) {
      screen.update(t, 0.25);
      fled.material.emissiveIntensity = 1.6 + 0.8 * Math.sin(t * 2.3);
      fob.position.y = -H / 2 + 0.1 + Math.sin(t * 1.2) * 0.04;
    },
    height: H,
  };
}
