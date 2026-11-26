import * as THREE from 'three';

const INK = 0x14101a;
const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
const glow = (color) => new THREE.MeshBasicMaterial({ color });

const outlineMat = (t) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { t: { value: t } },
  vertexShader: 'uniform float t; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * t, 1.0); }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.078, 0.063, 0.102, 1.0); }',
});

function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ink = 0.018, flat = false) {
  const m = new THREE.Mesh(geo, flat ? glow(color) : toon(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (ink) {
    const o = new THREE.Mesh(geo, outlineMat(ink / Math.max(sx, sy, sz, 0.3)));
    m.add(o);
  }
  return m;
}
const ball = (r, color, x, y, z, sx, sy, sz, ink) => part(new THREE.SphereGeometry(r, 32, 20), color, x, y, z, sx, sy, sz, ink);
const cone = (r, h, color, x, y, z, ink) => part(new THREE.ConeGeometry(r, h, 24), color, x, y, z, 1, 1, 1, ink);
const cap = (r, len, color, x, y, z, ink = 0.012) => part(new THREE.CapsuleGeometry(r, len, 6, 14), color, x, y, z, 1, 1, 1, ink);

function eyes(g, sepX, y, z, r, color = 0xffffff, look = 0, pupil = 0.34, tall = 1.25) {
  [-1, 1].forEach((s) => {
    g.add(ball(r, color, s * sepX, y, z, 1, tall, 0.55, 0.014));
    g.add(ball(r * pupil, INK, s * sepX - s * look * r * 0.2, y - r * 0.05, z + r * 0.6, 1, 1.2, 0.5, 0));
  });
}
function smile(g, y, z, w, depth = 1, color = 0x5a1230) {
  const t = part(new THREE.TorusGeometry(w, 0.013, 8, 24, Math.PI), color, 0, y, z, 1, depth, 1, 0);
  t.rotation.z = Math.PI;
  g.add(t);
}
function limbs(g, o) {
  [-1, 1].forEach((s) => {
    const arm = cap(o.armR, o.armLen, o.skin, s * o.armX, o.armY, 0.02);
    arm.rotation.z = s * 0.35;
    g.add(arm);
    g.add(ball(o.armR * 1.7, o.skin, s * (o.armX + Math.sin(0.35) * (o.armLen / 2 + o.armR)), o.armY - Math.cos(0.35) * (o.armLen / 2 + o.armR), 0.02, 1, 1, 1, 0.012));
    g.add(cap(o.legR, o.legLen, o.skin, s * o.legX, o.legY, 0));
    g.add(ball(o.footR, o.shoe || o.skin, s * o.legX, o.legY - o.legLen / 2 - o.legR * 0.8, 0.07, 1.15, 0.55, 1.5, 0.014));
  });
}

function brow(g, x, y, z, w, tilt, color = INK) {
  const c = cap(0.018, w, color, x, y, z, 0);
  c.rotation.z = Math.PI / 2 + tilt;
  g.add(c);
}

export function gumball() {
  const g = new THREE.Group();
  const B = 0x2f8fe8, L = 0x9fd4fa, P = 0xf59ac0, SHIRT = 0xffffff, PANTS = 0x23233f;
  g.add(ball(0.66, B, 0, 1.3, 0, 1.2, 1.02, 0.9, 0.022));
  [-1, 1].forEach((s) => {
    const e = cone(0.17, 0.3, B, s * 0.36, 1.97, 0, 0.018);
    e.rotation.z = -s * 0.35;
    g.add(e);
    const ei = cone(0.085, 0.18, P, s * 0.36 - s * 0.012, 1.95, 0.08, 0);
    ei.rotation.z = -s * 0.35;
    g.add(ei);
    brow(g, s * 0.17, 1.7, 0.5, 0.12, -s * 0.25);
    [0.1, 0, -0.1].forEach((dy, i) => {
      const st = cap(0.008, 0.15, INK, s * 0.56, 1.02 + dy, 0.34, 0);
      st.rotation.z = Math.PI / 2 - s * (0.35 - i * 0.28);
      st.rotation.y = s * 0.7;
      g.add(st);
    });
  });
  g.add(ball(0.3, L, 0, 1.03, 0.36, 1.3, 0.78, 0.7, 0.012));
  eyes(g, 0.17, 1.46, 0.55, 0.15, 0xffffff, 0.3, 0.4, 1.15);
  g.add(part(new THREE.ConeGeometry(0.07, 0.08, 3), P, 0, 1.12, 0.6, 1.3, 1, 0.6, 0.008));
  smile(g, 1.0, 0.6, 0.13, 1, 0x3a0c20);

  g.add(part(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 24), SHIRT, 0, 0.46, 0, 1, 1, 0.85, 0.014));
  const collar = part(new THREE.TorusGeometry(0.105, 0.025, 10, 24), 0x8a5a2b, 0, 0.61, 0, 1, 1, 0.85, 0.008);
  collar.rotation.x = Math.PI / 2;
  g.add(collar);
  g.add(part(new THREE.CylinderGeometry(0.145, 0.16, 0.16, 24), PANTS, 0, 0.28, 0, 1, 1, 0.85, 0.014));
  const tail = cap(0.03, 0.3, B, 0.17, 0.1, -0.16, 0.01);
  tail.rotation.z = -0.9;
  g.add(tail);
  [-1, 1].forEach((s) => {
    const arm = cap(0.04, 0.2, B, s * 0.19, 0.46, 0.02);
    arm.rotation.z = s * 0.35;
    g.add(arm);
    g.add(ball(0.06, B, s * 0.255, 0.33, 0.02, 1, 1, 1, 0.012));
    g.add(cap(0.04, 0.08, B, s * 0.07, 0.15, 0));
    g.add(part(new THREE.CylinderGeometry(0.048, 0.05, 0.06, 16), 0xffffff, s * 0.07, 0.09, 0, 1, 1, 1, 0.01));
    g.add(ball(0.09, B, s * 0.07, 0.04, 0.05, 1.1, 0.5, 1.5, 0.012));
  });
  return g;
}

export function darwin() {
  const g = new THREE.Group();
  const O = 0xff8a1c, LO = 0xffa84d, GREEN = 0x1fbf7a;
  g.add(ball(0.62, O, 0, 0.9, 0, 1.18, 1.0, 0.95, 0.022));
  g.add(ball(0.22, LO, -0.3, 1.3, 0.4, 1, 0.6, 0.3, 0));
  [-0.12, 0, 0.12].forEach((dx, i) => {
    const t = cone(0.08, 0.26 - Math.abs(dx) * 0.6, 0xffb55a, dx * 1.4, 1.58, 0, 0.012);
    t.rotation.z = -dx * 2.2;
    t.scale.set(1, 1, 0.4);
    g.add(t);
  });
  [-1, 1].forEach((s) => {
    const f = cone(0.1, 0.24, 0xffb55a, s * 0.8, 0.92, 0, 0.012);
    f.rotation.z = -s * 1.45;
    f.scale.set(1, 1, 0.4);
    g.add(f);
    brow(g, s * 0.2, 1.3, 0.55, 0.15, -s * 0.3);
    g.add(ball(0.08, LO, s * 0.42, 0.78, 0.55, 1, 1, 0.5, 0));
  });
  eyes(g, 0.2, 1.05, 0.55, 0.2, 0xffffff, 0.15, 0.5, 1.25);
  smile(g, 0.82, 0.58, 0.24, 1, 0x2a0a14);
  [-1, 1].forEach((s) => {
    const arm = cap(0.04, 0.16, O, s * 0.72, 0.62, 0);
    arm.rotation.z = s * 0.7;
    g.add(arm);
    g.add(ball(0.055, O, s * 0.8, 0.52, 0, 1, 1, 1, 0.01));
    g.add(cap(0.045, 0.1, O, s * 0.2, 0.3, 0));
    g.add(ball(0.12, GREEN, s * 0.2, 0.14, 0.05, 1.05, 0.7, 1.4, 0.012));
    g.add(ball(0.12, 0xffffff, s * 0.2, 0.08, 0.05, 1.1, 0.28, 1.45, 0.008));
  });
  return g;
}

function bunnyEars(g, color, inner, h, w, x, y, tilt) {
  [-1, 1].forEach((s) => {
    const e = ball(w, color, s * x, y + h / 2, 0, 1, h / w, 0.45, 0.016);
    e.rotation.z = -s * tilt;
    g.add(e);
    const i = ball(w * 0.6, inner, s * x, y + h / 2, 0.035, 1, h / w * 0.8, 0.3, 0);
    i.rotation.z = -s * tilt;
    g.add(i);
  });
}

export function anais() {
  const g = new THREE.Group();
  const P = 0xf48fb8, LP = 0xffc6dc, D = 0x7e5fd0;
  g.add(ball(0.36, P, 0, 1.08, 0, 1.12, 1, 0.9, 0.018));
  bunnyEars(g, P, LP, 0.62, 0.1, 0.17, 1.35, 0.13);
  eyes(g, 0.14, 1.12, 0.3, 0.1, 0xffffff, 0.3);
  g.add(ball(0.04, 0xc23d78, 0, 1.0, 0.33, 1.2, 0.8, 0.8, 0.006));
  smile(g, 0.93, 0.34, 0.07);
  const dress = part(new THREE.CylinderGeometry(0.13, 0.3, 0.5, 28), D, 0, 0.58, 0, 1, 1, 0.85, 0.016);
  g.add(dress);
  const collar = part(new THREE.TorusGeometry(0.15, 0.03, 10, 24), 0xffffff, 0, 0.83, 0, 1, 1, 0.85, 0.008);
  collar.rotation.x = Math.PI / 2;
  g.add(collar);
  limbs(g, { skin: P, armR: 0.035, armLen: 0.24, armX: 0.17, armY: 0.66, legR: 0.035, legLen: 0.2, legX: 0.08, legY: 0.16, footR: 0.08, shoe: 0xffffff });
  return g;
}

export function richard() {
  const g = new THREE.Group();
  const P = 0xf57aa6, LP = 0xffbdd4;
  g.add(ball(0.45, P, 0, 1.45, 0, 1.12, 1, 0.9, 0.02));
  bunnyEars(g, P, LP, 0.75, 0.12, 0.26, 1.78, 0.1);
  eyes(g, 0.17, 1.52, 0.4, 0.13, 0xffffff, 0.3);
  g.add(ball(0.05, 0xc23d78, 0, 1.38, 0.43, 1.3, 0.85, 0.8, 0.008));
  smile(g, 1.25, 0.43, 0.13);
  [-1, 1].forEach((s) => g.add(part(new THREE.BoxGeometry(0.075, 0.1, 0.03), 0xffffff, s * 0.04, 1.2, 0.44, 1, 1, 1, 0.008)));
  g.add(ball(0.42, P, 0, 0.78, 0, 1, 1.05, 0.85, 0.02));
  g.add(ball(0.3, LP, 0, 0.72, 0.16, 1, 1.1, 0.55, 0.012));
  limbs(g, { skin: P, armR: 0.06, armLen: 0.34, armX: 0.42, armY: 0.82, legR: 0.07, legLen: 0.26, legX: 0.18, legY: 0.2, footR: 0.17 });
  return g;
}

function cutoutShape(g, color, flat = true) {
  const mats = (c) => (flat ? glow(c) : toon(c));
  const add = (shape, z, d) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), mats(color));
    m.position.z = z;
    g.add(m);
    return m;
  };
  const head = new THREE.Shape();
  head.absellipse(0, 2.2, 0.38, 0.46, 0, Math.PI * 2);
  add(head, 0, 0.05);
  const body = new THREE.Shape();
  body.moveTo(-0.12, 1.85);
  body.lineTo(0.12, 1.85);
  body.lineTo(0.2, 0.75);
  body.lineTo(-0.2, 0.75);
  add(body, 0, 0.05);
  const arm = (s) => {
    const a = new THREE.Shape();
    a.moveTo(s * 0.1, 1.82);
    a.lineTo(s * 0.18, 1.78);
    a.lineTo(s * 0.75, 0.5);
    a.lineTo(s * 0.66, 0.46);
    add(a, 0, 0.05);
  };
  arm(-1);
  arm(1);
  const leg = (s) => {
    const l = new THREE.Shape();
    l.moveTo(s * 0.02, 0.8);
    l.lineTo(s * 0.2, 0.8);
    l.lineTo(s * 0.17, 0);
    l.lineTo(s * 0.04, 0);
    add(l, 0, 0.05);
  };
  leg(-1);
  leg(1);
}

export function villain(scary) {
  const g = new THREE.Group();
  if (scary) {
    cutoutShape(g, 0x07070b, true);
    [-1, 1].forEach((s) => {
      g.add(part(new THREE.SphereGeometry(0.075, 20, 14), 0xffe94d, s * 0.16, 2.22, 0.08, 1, 1.4, 0.4, 0, true));
      const halo = part(new THREE.SphereGeometry(0.16, 20, 14), 0xffe94d, s * 0.16, 2.22, 0.02, 1, 1.5, 0.2, 0, true);
      halo.material.transparent = true;
      halo.material.opacity = 0.2;
      g.add(halo);
    });
    for (let i = 0; i < 9; i++) {
      const tooth = part(new THREE.ConeGeometry(0.022, 0.07, 3), 0xffe94d, -0.2 + i * 0.05, 2.02 + (i % 2 ? 0.035 : -0.035), 0.07, 1, 1, 0.3, 0, true);
      tooth.rotation.z = i % 2 ? Math.PI : 0;
      g.add(tooth);
    }
    [-1, 1].forEach((s) => {
      const brow = part(new THREE.BoxGeometry(0.2, 0.03, 0.02), 0x07070b, s * 0.16, 2.36, 0.09, 1, 1, 1, 0, true);
      brow.rotation.z = s * -0.45;
      g.add(brow);
    });
  } else {
    cutoutShape(g, 0x9a7bd8, false);
    [[-0.15, 2.28, 0.15], [0.17, 2.26, 0.12]].forEach(([x, y, r]) => {
      g.add(part(new THREE.SphereGeometry(r, 24, 16), 0xffffff, x, y, 0.1, 1, 1, 0.4, 0.014));
      g.add(part(new THREE.SphereGeometry(r * 0.42, 16, 12), INK, x + r * 0.2, y - r * 0.15, 0.2, 1, 1, 0.4, 0));
    });
    const m = part(new THREE.TorusGeometry(0.17, 0.016, 8, 18, Math.PI), 0x5a1230, 0, 2.02, 0.07, 1, 0.8, 1, 0, false);
    m.rotation.z = Math.PI;
    g.add(m);
  }
  return g;
}

export const CAST = {
  gumball: { build: gumball, name: 'Gumball' },
  darwin: { build: darwin, name: 'Darwin' },
  anais: { build: anais, name: 'Anais' },
  richard: { build: richard, name: 'Richard' },
  vscary: { build: () => villain(true), name: 'Villain, scary mode' },
  vsoft: { build: () => villain(false), name: 'Villain, soft mode' },
};
