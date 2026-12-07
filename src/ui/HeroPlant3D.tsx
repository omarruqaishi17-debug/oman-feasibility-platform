/** Home hero: a live, cinematic 3D render of an Omani coastal industrial plant at dusk.
 *  Open steel structures with bracing, gratings, stairs and air-cooler fans; columns and stacks with platforms and
 *  caged ladders; pipe racks, tank farm, bullets and spheres with working lights; drifting smoke, a burning flare, a steaming cooling tower,
 *  a solar field and wind turbines, under a sunset sky by the sea; the camera drifts slowly around it.
 *  Original artwork (illustrative, not a specific plant). Works offline; falls back to the SVG scene
 *  when WebGL is unavailable, and holds a still frame when the viewer prefers reduced motion. */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import HeroScene from './HeroScene';

// deterministic pseudo-random so the scene is identical on every load
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sunDir: { value: new THREE.Vector3(-1, 0.035, -0.55).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 sunDir;
      void main(){
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 zenith = vec3(0.025, 0.05, 0.12);
        vec3 mid = vec3(0.16, 0.20, 0.36);
        vec3 horizon = vec3(0.85, 0.42, 0.24);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        col = mix(col, zenith, smoothstep(0.18, 0.75, h));
        float s = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.5, 0.22) * pow(s, 24.0) * 0.4;   // sun halo
        col += vec3(1.0, 0.85, 0.6) * pow(s, 2000.0) * 4.0;   // sun disc
        col = mix(col, vec3(0.9, 0.45, 0.25), smoothstep(0.02, -0.12, h) * 0.6);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/** Instanced parts: thousands of beams, pipes and rails in a handful of draw calls. */
class Parts {
  list: THREE.Matrix4[] = [];
  private static up = new THREE.Vector3(0, 1, 0);
  constructor(private geo: THREE.BufferGeometry, private mat: THREE.Material, private shadow = true) {}
  /** axis-aligned block centred at (x, y, z) */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    this.list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)));
  }
  /** member from a to b with thickness t */
  line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number) {
    const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz);
    const d = b.clone().sub(a), len = d.length();
    if (len < 1e-3) return;
    const q = new THREE.Quaternion().setFromUnitVectors(Parts.up, d.normalize());
    this.list.push(new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(t, len, t)));
  }
  /** horizontal ring of n straight members (handrails, stiffener rings) */
  ring(x: number, y: number, z: number, r: number, t: number, n = 16, from = 0, to = Math.PI * 2) {
    for (let k = 0; k < n; k++) {
      const a0 = from + ((to - from) * k) / n, a1 = from + ((to - from) * (k + 1)) / n;
      this.line(x + Math.cos(a0) * r, y, z + Math.sin(a0) * r, x + Math.cos(a1) * r, y, z + Math.sin(a1) * r, t);
    }
  }
  build(scene: THREE.Scene) {
    if (!this.list.length) return;
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.list.length);
    this.list.forEach((x, k) => m.setMatrixAt(k, x));
    m.castShadow = this.shadow; m.receiveShadow = true;
    scene.add(m);
  }
}

function buildScene(scene: THREE.Scene) {
  const R = rng(7);
  const anim: ((t: number) => void)[] = [];
  const clad = new THREE.MeshStandardMaterial({ color: 0xc4c8cd, metalness: 0.7, roughness: 0.38 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, metalness: 0.2, roughness: 0.55 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x8d8a85, roughness: 0.92 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b313a, metalness: 0.6, roughness: 0.55 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x7a5a44, metalness: 0.4, roughness: 0.7 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffc27a });
  const lampCool = new THREE.MeshBasicMaterial({ color: 0xcfe7ff });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const thinCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  // structural steel (grey), handrails and ladders (safety yellow), pipes (three finishes), gratings
  const steelP = new Parts(unitBox, new THREE.MeshStandardMaterial({ color: 0x5f666f, metalness: 0.55, roughness: 0.5 }));
  const railP = new Parts(thinCyl, new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.3, roughness: 0.55 }), false);
  const pipeS = new Parts(unitCyl, new THREE.MeshStandardMaterial({ color: 0xb9bec5, metalness: 0.8, roughness: 0.3 }));
  const pipeW = new Parts(unitCyl, white);
  const pipeR = new Parts(unitCyl, rust);
  const grateP = new Parts(unitBox, new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.5, roughness: 0.7 }));
  const concP = new Parts(unitBox, concrete);
  const winP = new Parts(unitBox, lamp, false);
  const pipes = [pipeS, pipeW, pipeR];

  // sky, fog, light
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMaterial()));
  scene.fog = new THREE.FogExp2(0x3a3440, 0.0013);
  scene.add(new THREE.HemisphereLight(0xa9bce6, 0x4a3426, 1.15));
  const fill = new THREE.DirectionalLight(0x9db7ff, 1.1); fill.position.set(220, 140, 320); scene.add(fill);
  const sun = new THREE.DirectionalLight(0xffb27a, 2.8);
  sun.position.set(-480, 60, -200);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 1300 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // desert ground with gentle dunes
  const g = new THREE.PlaneGeometry(1600, 1600, 160, 160);
  const pos = g.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k);
    const d = Math.hypot(x, y);
    pos.setZ(k, d > 170 ? Math.sin(x * 0.012) * Math.cos(y * 0.009) * 6 * Math.min(1, (d - 170) / 200) : 0);
  }
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8a6a4e, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(240, 170), new THREE.MeshStandardMaterial({ color: 0x4d4a46, roughness: 0.88 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.05, -35); pad.receiveShadow = true;
  scene.add(pad);
  // roads around the units
  for (const [x, z, w, d] of [[0, 2, 230, 5], [0, -66, 230, 5], [-58, -32, 5, 140], [56, -32, 5, 140]] as number[][]) concP.box(x, 0.08, z, w, 0.06, d);

  // the sea behind the plant
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900), new THREE.MeshStandardMaterial({ color: 0x15253a, metalness: 0.9, roughness: 0.18 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.3, -560);
  scene.add(sea);

  const add = (m: THREE.Mesh) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const lampGeo = new THREE.SphereGeometry(0.5, 6, 6);
  const dots = new Map<THREE.Material, Parts>();
  const dot = (x: number, y: number, z: number, mat: THREE.Material = lamp) => {
    if (!dots.has(mat)) dots.set(mat, new Parts(lampGeo, mat, false));
    dots.get(mat)!.box(x, y, z, 0.76, 0.76, 0.76);
  };
  const beacon = new THREE.MeshBasicMaterial({ color: 0xff3a2a });

  /** caged ladder up the side of a vessel, at angle a, from y0 to y1 */
  const ladder = (x: number, z: number, r: number, a: number, y0: number, y1: number) => {
    const cx = x + Math.cos(a) * (r + 0.6), cz = z + Math.sin(a) * (r + 0.6);
    const tx = -Math.sin(a) * 0.35, tz = Math.cos(a) * 0.35;
    railP.line(cx + tx, y0, cz + tz, cx + tx, y1, cz + tz, 0.12);
    railP.line(cx - tx, y0, cz - tz, cx - tx, y1, cz - tz, 0.12);
    for (let y = y0 + 2.5; y < y1; y += 1.6) railP.ring(cx + Math.cos(a) * 0.45, y, cz + Math.sin(a) * 0.45, 0.55, 0.06, 6, a - Math.PI / 2, a + Math.PI / 2);
  };
  /** circular platform with handrail around a vessel */
  const platform = (x: number, y: number, z: number, r: number, w = 1.6, from = 0, to = Math.PI * 2) => {
    const n = 18;
    for (let k = 0; k < n; k++) {
      const a = from + ((to - from) * (k + 0.5)) / n, rr = r + w / 2;
      const seg = ((to - from) * rr) / n + 0.1;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), new THREE.Vector3(w, 0.18, seg));
      grateP.list.push(m);
      if (k % 3 === 0) steelP.line(x + Math.cos(a) * r, y - 1.2, z + Math.sin(a) * r, x + Math.cos(a) * (r + w), y - 0.05, z + Math.sin(a) * (r + w), 0.14);
    }
    railP.ring(x, y + 1.1, z, r + w, 0.08, 24, from, to);
    railP.ring(x, y + 0.55, z, r + w, 0.05, 24, from, to);
    for (let k = 0; k <= 8; k++) { const a = from + ((to - from) * k) / 8; railP.line(x + Math.cos(a) * (r + w), y, z + Math.sin(a) * (r + w), x + Math.cos(a) * (r + w), y + 1.1, z + Math.sin(a) * (r + w), 0.07); }
  };

  /** distillation / absorber column with platforms, caged ladder, nozzles and a down-comer pipe */
  const column = (x: number, z: number, h: number, r: number) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, 2.2, 24), concrete)).position.set(x, 1.1, z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), clad)).position.set(x, h / 2 + 2, z);
    add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), clad)).position.set(x, h + 2, z);
    for (let y = 6; y < h; y += 3.2) steelP.ring(x, y, z, r + 0.04, 0.12, 20);
    const a = 0.6 + R() * 1.4;
    for (let y = 12; y < h; y += 9) platform(x, y, z, r, 1.5, a - 1.6, a + 1.6);
    platform(x, h + 2, z, r * 0.9, 1.2);
    ladder(x, z, r + 1.5, a, 2, h + 2);
    const pa = a + Math.PI * 0.75;
    pipeS.line(x + Math.cos(pa) * (r + 0.9), 1, z + Math.sin(pa) * (r + 0.9), x + Math.cos(pa) * (r + 0.9), h + 3.5, z + Math.sin(pa) * (r + 0.9), 0.7);
    pipeS.line(x + Math.cos(pa) * (r + 0.9), h + 3.5, z + Math.sin(pa) * (r + 0.9), x, h + 3.5, z, 0.7);
    for (let y = 10; y < h; y += 7) { const na = R() * 6.28; pipeW.line(x + Math.cos(na) * r, y, z + Math.sin(na) * r, x + Math.cos(na) * (r + 2.2), y, z + Math.sin(na) * (r + 2.2), 0.5); }
    for (let y = 12; y < h; y += 9) dot(x + Math.cos(a) * (r + 2.4), y + 2, z + Math.sin(a) * (r + 2.4));
    dot(x, h + 2 + r + 0.2, z, beacon);
  };

  /** multi-level open steel structure with bracing, gratings, handrails, stairs and equipment */
  const frame = (x0: number, z0: number, nx: number, nz: number, levels: number, bay = 6, lh = 6) => {
    const w = nx * bay, d = nz * bay, H = levels * lh;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      concP.box(x0 + i * bay, 0.4, z0 + j * bay, 1.4, 0.8, 1.4);
      steelP.box(x0 + i * bay, H / 2, z0 + j * bay, 0.5, H, 0.5);
    }
    for (let l = 1; l <= levels; l++) {
      const y = l * lh;
      for (let i = 0; i <= nx; i++) steelP.box(x0 + i * bay, y, z0 + d / 2, 0.4, 0.55, d);
      for (let j = 0; j <= nz; j++) steelP.box(x0 + w / 2, y, z0 + j * bay, w, 0.55, 0.4);
      if (l < levels || R() > 0.3) grateP.box(x0 + w / 2, y + 0.32, z0 + d / 2, w, 0.1, d);
      // perimeter handrail
      for (const zz of [z0 - 0.2, z0 + d + 0.2]) { railP.line(x0, y + 1.1, zz, x0 + w, y + 1.1, zz, 0.08); railP.line(x0, y + 0.6, zz, x0 + w, y + 0.6, zz, 0.05); }
      for (const xx of [x0 - 0.2, x0 + w + 0.2]) { railP.line(xx, y + 1.1, z0, xx, y + 1.1, z0 + d, 0.08); railP.line(xx, y + 0.6, z0, xx, y + 0.6, z0 + d, 0.05); }
      // X-bracing on the outer faces, alternating bays
      const y0 = y - lh;
      for (let i = 0; i < nx; i++) if ((i + l) % 2 === 0) for (const zz of [z0, z0 + d]) {
        steelP.line(x0 + i * bay, y0, zz, x0 + (i + 1) * bay, y, zz, 0.28);
        steelP.line(x0 + (i + 1) * bay, y0, zz, x0 + i * bay, y, zz, 0.28);
      }
      for (let j = 0; j < nz; j++) if ((j + l) % 2 === 1) for (const xx of [x0, x0 + w]) {
        steelP.line(xx, y0, z0 + j * bay, xx, y, z0 + (j + 1) * bay, 0.28);
      }
      // stair flight on the end face
      railP.line(x0 + w + 1.4, y0 + 0.3, z0 + (l % 2 ? 0.5 : d - 0.5), x0 + w + 1.4, y + 0.3, z0 + (l % 2 ? d - 0.5 : 0.5), 0.12);
      steelP.line(x0 + w + 0.8, y0 + 0.1, z0 + (l % 2 ? 0.5 : d - 0.5), x0 + w + 0.8, y + 0.1, z0 + (l % 2 ? d - 0.5 : 0.5), 0.35);
      // equipment on each level: vertical drums, horizontal drums, exchanger bundles
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cx = x0 + (i + 0.5) * bay, cz = z0 + (j + 0.5) * bay, u = R();
        if (u < 0.28) {
          const hh = lh * (0.6 + R() * 0.3), rr = 1 + R() * 0.8;
          add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, hh, 16), R() > 0.5 ? clad : white)).position.set(cx, y0 + 0.4 + hh / 2, cz);
        } else if (u < 0.5) {
          const m = add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, bay * 0.8, 16), R() > 0.4 ? white : clad));
          m.rotation.z = Math.PI / 2; m.position.set(cx, y0 + 1.8, cz);
          for (const s of [-1, 1]) steelP.box(cx + s * bay * 0.25, y0 + 0.8, cz, 0.4, 1, 1.8);
        } else if (u < 0.62) {
          for (const s of [-0.7, 0.7]) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, bay * 0.9, 12), clad)); m.rotation.x = Math.PI / 2; m.position.set(cx + s, y0 + 1.4, cz); }
        }
        if (u > 0.25 && u < 0.75) dot(cx, y - 0.6, cz + bay / 2 - 0.3);
      }
    }
    // pipes rising through the structure and running across the top
    for (let k = 0; k < 6; k++) {
      const px = x0 + R() * w, pz = z0 + (R() > 0.5 ? -0.8 : d + 0.8), P = pipes[k % 3];
      P.line(px, 0.5, pz, px, H + 1.5 + R() * 2, pz, 0.45 + R() * 0.4);
    }
    // air coolers on the roof: fan decks with turning fans
    for (let i = 0; i < nx; i++) {
      const cx = x0 + (i + 0.5) * bay, cz = z0 + d / 2;
      grateP.box(cx, H + 2.2, cz, bay - 0.4, 0.5, d - 0.8);
      steelP.box(cx, H + 1.2, cz, bay - 0.4, 1.6, 0.3);
      const fan = new THREE.Group(); fan.position.set(cx, H + 2.6, cz); scene.add(fan);
      for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, d * 0.36), dark); bl.rotation.y = (b * Math.PI * 2) / 3; bl.position.set(0, 0, 0); fan.add(bl); }
      const sp = 3 + R() * 2;
      anim.push((t) => { fan.rotation.y = t * sp; });
    }
  };

  /** chimney inside a four-legged lattice tower, with banded shell, platforms and a caged ladder */
  const stack = (x: number, z: number, h: number, r: number, smoke: number) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 28), white)).position.set(x, h / 2, z);
    for (let y = h - 12; y < h; y += 3) add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.87, r * 0.87, 1.2, 28), new THREE.MeshStandardMaterial({ color: 0xb8432f, roughness: 0.7 }))).position.set(x, y, z);
    for (let y = 4; y < h - 12; y += 4) steelP.ring(x, y, z, r * (1 - (0.15 * y) / h) + 0.03, 0.14, 22);
    const L = r + 3, top = h * 0.82;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) steelP.line(x + sx * L, 0, z + sz * L, x + sx * (r + 1.2), top, z + sz * (r + 1.2), 0.45);
    for (let y = 8; y < top; y += 8) {
      const f0 = y / top, f1 = Math.min(1, (y + 8) / top), l0 = L - (L - r - 1.2) * f0, l1 = L - (L - r - 1.2) * f1;
      for (const [ax, az, bx, bz] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) {
        steelP.line(x + ax * l0, y, z + az * l0, x + bx * l0, y, z + bz * l0, 0.25);
        steelP.line(x + ax * l0, y - 8, z + az * l0, x + bx * l1, y, z + bz * l1, 0.18);
      }
      if (y % 24 === 0) platform(x, y, z, r * (1 - (0.15 * y) / h), 1.8);
    }
    platform(x, h - 13, z, r * 0.9, 1.8);
    ladder(x, z, r * 0.95, -0.4, 0, h - 1);
    dot(x, h + 0.6, z, beacon);
    addSmoke(x, h + 1, z, smoke, r);
  };

  const puff = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!;
    // a lumpy cloud, like the billows in an engraving
    for (let k = 0; k < 9; k++) {
      const px = 34 + ((k * 37) % 60), py = 40 + ((k * 23) % 48), pr = 22 + ((k * 13) % 16);
      const gr = x.createRadialGradient(px, py, 0, px, py, pr);
      gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(c);
  })();
  function addSmoke(x: number, y: number, z: number, n: number, r: number, color = 0xb8b0aa, rise = 40, spread = 26, speed = 0.03) {
    const sprites: THREE.Sprite[] = [];
    for (let k = 0; k < n; k++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color, transparent: true, depthWrite: false, opacity: 0 }));
      sp.userData.p = k / n; sp.userData.rot = R() * 6; scene.add(sp); sprites.push(sp);
    }
    anim.push((t) => {
      for (const sp of sprites) {
        const p = (sp.userData.p + t * speed) % 1;
        sp.position.set(x + p * spread + Math.sin(p * 7 + sp.userData.rot) * 1.5, y + p * rise, z - p * 4);
        const s = r * 3 + p * 30; sp.scale.set(s, s, 1);
        sp.material.rotation = sp.userData.rot + p * 0.8;
        sp.material.opacity = Math.min(1, p * 6) * (1 - p) * 0.9;
      }
    });
  }

  /** storage tank with spiral stair, roof handrail and a bund wall */
  const tank = (x: number, z: number, r: number, h: number, mat: THREE.Material) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat)).position.set(x, h / 2, z);
    add(new THREE.Mesh(new THREE.ConeGeometry(r + 0.2, r * 0.18, 48), mat)).position.set(x, h + r * 0.09, z);
    for (let y = 2.4; y < h; y += 2.4) steelP.ring(x, y, z, r + 0.03, 0.1, 32);
    railP.ring(x, h + 1.2, z, r - 0.3, 0.08, 32);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; railP.line(x + Math.cos(a) * (r - 0.3), h + 0.1, z + Math.sin(a) * (r - 0.3), x + Math.cos(a) * (r - 0.3), h + 1.2, z + Math.sin(a) * (r - 0.3), 0.06); }
    // spiral stair: inclined stringer plus outer handrail
    const turns = 0.55, n = 16;
    for (let k = 0; k < n; k++) {
      const a0 = 0.3 + (k / n) * turns * 6.283, a1 = 0.3 + ((k + 1) / n) * turns * 6.283, y0 = (k / n) * h, y1 = ((k + 1) / n) * h;
      steelP.line(x + Math.cos(a0) * (r + 0.6), y0, z + Math.sin(a0) * (r + 0.6), x + Math.cos(a1) * (r + 0.6), y1, z + Math.sin(a1) * (r + 0.6), 0.5);
      railP.line(x + Math.cos(a0) * (r + 1.2), y0 + 1.1, z + Math.sin(a0) * (r + 1.2), x + Math.cos(a1) * (r + 1.2), y1 + 1.1, z + Math.sin(a1) * (r + 1.2), 0.07);
    }
    const b = r + 4;
    for (const [bx, bz, sx, sz] of [[0, -b, 2 * b, 0.6], [0, b, 2 * b, 0.6], [-b, 0, 0.6, 2 * b], [b, 0, 0.6, 2 * b]]) concP.box(x + bx, 0.6, z + bz, sx, 1.2, sz);
    dot(x + r + 1, h * 0.5, z + 1);
  };

  // ---- Main process area: two big structures joined by a pipe rack ----
  frame(-34, -44, 4, 3, 4);             // reformer / synthesis structure (24 × 18 m, 4 levels)
  frame(8, -50, 3, 3, 5, 6, 5.6);       // compression structure
  frame(-18, -14, 3, 2, 3);             // utilities structure in front
  frame(30, -18, 2, 2, 3, 6, 5);        // small package unit
  column(-2, -30, 52, 2.8);
  column(5, -26, 40, 2.2);
  column(-8, -22, 34, 1.8);
  column(34, -46, 44, 2.4);
  column(42, -40, 30, 1.7);
  frame(-10, -78, 4, 2, 4, 6, 6.5);      // back synthesis structure
  frame(-56, -80, 3, 2, 3);
  column(-26, -74, 46, 2.2);
  column(18, -84, 56, 3.0);
  column(26, -80, 36, 1.9);
  column(-40, -60, 30, 1.6);
  // primary reformer: firebox with rows of tube outlets and a convection section
  add(new THREE.Mesh(new THREE.BoxGeometry(20, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8c4f3a, roughness: 0.8 }))).position.set(-68, 7, -100);
  add(new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), dark)).position.set(-54, 11, -100);
  for (let k = 0; k < 12; k++) pipeS.line(-77 + k * 1.6, 14, -100, -77 + k * 1.6, 18, -100, 0.35);
  stack(-46, -26, 74, 2.6, 22);
  stack(22, -60, 62, 2.0, 16);

  // pipe rack: two tiers along the road, many pipes, risers and an expansion loop
  const rx0 = -70, rx1 = 72, rz = -6;
  for (let x = rx0; x <= rx1; x += 8) {
    concP.box(x, 0.4, rz - 3, 1.2, 0.8, 1.2); concP.box(x, 0.4, rz + 3, 1.2, 0.8, 1.2);
    steelP.box(x, 5, rz - 3, 0.5, 10, 0.5); steelP.box(x, 5, rz + 3, 0.5, 10, 0.5);
    for (const y of [6, 9.5]) steelP.box(x, y, rz, 0.45, 0.5, 6.8);
    if ((x - rx0) % 16 === 0) { steelP.line(x, 2, rz - 3, x, 6, rz + 3, 0.2); dot(x, 10.2, rz, lampCool); }
  }
  for (const y of [6, 9.5]) {
    steelP.box((rx0 + rx1) / 2, y, rz - 3, rx1 - rx0, 0.4, 0.35);
    steelP.box((rx0 + rx1) / 2, y, rz + 3, rx1 - rx0, 0.4, 0.35);
    for (let p = 0; p < 7; p++) {
      const d = [0.9, 0.5, 0.7, 1.2, 0.5, 0.8, 0.6][p], z = rz - 2.6 + p * 0.85;
      pipes[(p + (y > 7 ? 1 : 0)) % 3].line(rx0, y + 0.25 + d / 2, z, rx1, y + 0.25 + d / 2, z, d);
    }
  }
  // expansion loop on the top tier
  { const lx = 40, z = rz + 1.6, y = 10.4; pipeS.line(lx, y, z, lx, y + 7, z, 0.8); pipeS.line(lx + 6, y, z, lx + 6, y + 7, z, 0.8); pipeS.line(lx, y + 7, z, lx + 6, y + 7, z, 0.8); }
  // risers from the rack into the structures
  for (const [x, z] of [[-30, -26], [-12, -14], [14, -32], [34, -18], [-2, -24]]) {
    const P = pipes[Math.floor(R() * 3)], y = 9.5 + 1;
    P.line(x, y, rz - 2, x, y + 4, rz - 2, 0.7); P.line(x, y + 4, rz - 2, x, y + 4, z, 0.7);
  }

  // tank farm (left) and horizontal bullets (right)
  tank(-82, -38, 9, 13, white); tank(-82, -64, 9, 13, white); tank(-104, -50, 11, 15, white); tank(-104, -76, 8, 11, clad);
  for (let k = 0; k < 4; k++) {
    const z = -78 + k * 5.5;
    const m = add(new THREE.Mesh(new THREE.CapsuleGeometry(2, 16, 8, 20), white)); m.rotation.z = Math.PI / 2; m.position.set(64, 3.4, z);
    for (const s of [-5, 5]) concP.box(64 + s, 0.9, z, 1, 1.8, 3.4);
    pipeS.line(64 - 9, 3.4, z, 64 - 12, 3.4, z, 0.4);
  }
  // spheres
  for (const [x, z] of [[78, -48], [92, -44], [85, -62]]) {
    add(new THREE.Mesh(new THREE.SphereGeometry(7.5, 32, 20), white)).position.set(x, 9.5, z);
    for (let a = 0; a < 8; a++) steelP.line(x + Math.cos(a * 0.785) * 6.6, 0, z + Math.sin(a * 0.785) * 6.6, x + Math.cos(a * 0.785) * 6.6, 9.5, z + Math.sin(a * 0.785) * 6.6, 0.5);
    railP.ring(x, 17.6, z, 2.6, 0.08, 12);
    railP.line(x + 6.6, 0, z + 2, x + 2.2, 17.2, z + 2, 0.12);
    dot(x + 7.8, 9.5, z + 1);
  }

  // control room, workshop and warehouse with rows of lit windows
  for (const [x, z, w, d, h] of [[-16, 14, 26, 10, 8], [24, 12, 20, 12, 10], [56, 10, 16, 10, 7]] as number[][]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), white)).position.set(x, h / 2, z);
    steelP.box(x, h + 0.3, z, w + 0.6, 0.6, d + 0.6);
    for (let row = 0; row < Math.floor(h / 3.5); row++) for (let c = 0; c < Math.floor(w / 3); c++) {
      if (R() < 0.25) continue;
      winP.box(x - w / 2 + 1.6 + c * 3, 2.2 + row * 3.4, z + d / 2 + 0.05, 1.8, 1.1, 0.05);
    }
    for (let k = 0; k < 3; k++) steelP.box(x - w / 3 + k * (w / 3), h + 1.2, z, 2.2, 1.6, 2.2); // roof units
  }

  // cooling tower with rising steam
  const prof: THREE.Vector2[] = [];
  for (let k = 0; k <= 20; k++) { const t = k / 20; prof.push(new THREE.Vector2(12 - 5.2 * Math.sin(t * Math.PI * 0.82) + t * 1.5, t * 34)); }
  const tower = add(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshStandardMaterial({ color: 0xb9b2a8, roughness: 0.9, side: THREE.DoubleSide })));
  tower.position.set(-20, 0, -96);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; concP.line(-20 + Math.cos(a) * 12, 0, -96 + Math.sin(a) * 12, -20 + Math.cos(a + 0.26) * 11.4, 3.2, -96 + Math.sin(a + 0.26) * 11.4, 0.5); }
  addSmoke(-20, 34, -96, 26, 5, 0xe2dbd4, 46, 30, 0.035);

  // flare stack with guy wires and a living flame
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 70, 12), dark)).position.set(70, 35, -24);
  for (const y of [20, 45, 68]) platform(70, y, -24, 1.1, 1.2);
  ladder(70, -24, 1.2, 2.4, 0, 69);
  for (const a of [0.4, 2.5, 4.6]) railP.line(70, 52, -24, 70 + Math.cos(a) * 40, 0.2, -24 + Math.sin(a) * 40, 0.06);
  const flameTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const x = c.getContext('2d')!; const gr = x.createRadialGradient(32, 96, 2, 32, 80, 60);
    gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,80,0.95)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.5)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 128);
    return new THREE.CanvasTexture(c);
  })();
  const flames = [0, 1, 2].map((k) => {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    f.position.set(70, 74 + k, -24); scene.add(f); return f;
  });
  const flareLight = new THREE.PointLight(0xff8a3a, 900, 160, 1.6);
  flareLight.position.set(70, 76, -24); scene.add(flareLight);
  anim.push((t) => {
    flames.forEach((f, k) => {
      const n = Math.sin(t * 9 + k * 2.1) * 0.5 + Math.sin(t * 23 + k) * 0.3;
      f.scale.set(5 + n * 1.2 - k, 11 + n * 3 - k * 2, 1);
      f.position.x = 70 + Math.sin(t * 3 + k) * 0.6 + k * 0.6;
    });
    flareLight.intensity = 800 + Math.sin(t * 17) * 160;
  });
  addSmoke(71, 82, -24, 10, 1.5, 0x6b625c, 30, 24, 0.045);

  // solar field in the foreground (left)
  const panelGeo = new THREE.BoxGeometry(6, 0.15, 3.4);
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x14284a, metalness: 0.7, roughness: 0.32 });
  const rows = 9, cols = 14;
  const panels = new THREE.InstancedMesh(panelGeo, panelMat, rows * cols);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(-0.42, 0.25, 0);
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    q.setFromEuler(e);
    const px = -175 + c * 7.4, pz = 40 + r * 7.6;
    m.compose(new THREE.Vector3(px, 2.2, pz), q, new THREE.Vector3(1, 1, 1));
    panels.setMatrixAt(n++, m);
    steelP.box(px, 1, pz, 0.25, 2, 0.25);
  }
  panels.castShadow = true; panels.receiveShadow = true; scene.add(panels);
  // perimeter fence with lights
  for (let x = -120; x <= 120; x += 6) { steelP.box(x, 1.2, 26, 0.15, 2.4, 0.15); if (x % 24 === 0) { steelP.box(x, 4, 26, 0.2, 8, 0.2); dot(x, 8.2, 26, lampCool); } }
  steelP.box(0, 2.3, 26, 240, 0.08, 0.08); steelP.box(0, 1.2, 26, 240, 0.06, 0.06);

  // wind turbines on the far ridge, blades turning
  for (let k = 0; k < 5; k++) {
    const x = -300 + k * 85 + R() * 20, z = -340 - R() * 60;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 70, 10), white)).position.set(x, 35, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 6), white)).position.set(x, 70, z);
    const hub = new THREE.Group(); hub.position.set(x, 70, z + 3); scene.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.6, 30, 0.4), white);
      blade.position.y = 15; const arm = new THREE.Group(); arm.rotation.z = (b * Math.PI * 2) / 3; arm.add(blade); hub.add(arm);
    }
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
    red.position.set(x, 72, z); scene.add(red);
    const speed = 0.5 + R() * 0.3, ph = R() * 6;
    anim.push((t) => { hub.rotation.z = -(t * speed + ph); (red.material as THREE.MeshBasicMaterial).color.setScalar(0).r = Math.sin(t * 2 + k) > 0.6 ? 1 : 0.25; });
  }

  // jetty and a gas carrier on the sea with deck lights
  steelP.box(-60, 2, -210, 4, 1, 300);
  const hull = add(new THREE.Mesh(new THREE.BoxGeometry(70, 7, 12), dark)); hull.position.set(-90, 3.5, -370);
  add(new THREE.Mesh(new THREE.BoxGeometry(10, 12, 11), white)).position.set(-120, 13, -370);
  for (let k = 0; k < 3; k++) add(new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), white)).position.set(-100 + k * 14, 7, -370);
  for (let k = 0; k < 12; k++) dot(-120 + k * 5.5, 8, -363.8);

  for (const p of [steelP, railP, pipeS, pipeW, pipeR, grateP, concP, winP, ...dots.values()]) p.build(scene);
  return anim;
}

export default function HeroPlant3D() {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'hero-gl';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
    const anim = buildScene(scene);
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.45, 0.9);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      // keep the plant framed on narrow screens
      camera.fov = w / h < 1 ? 58 : w / h < 1.5 ? 46 : 38;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0, t0 = 4;
    const frame = () => {
      const t = reduce ? t0 : t0 + clock.getElapsedTime();
      const a = 0.62 + Math.sin(t * 0.045) * 0.32; // slow drift around the plant
      const r = 148 - Math.sin(t * 0.06) * 12;
      camera.position.set(Math.sin(a) * r, 24 + Math.sin(t * 0.08) * 5, Math.cos(a) * r + 10);
      camera.lookAt(0, 36, -40);
      for (const f of anim) f(t);
      composer.render();
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (visible && !document.hidden) frame();
    };
    if (reduce) frame();
    else loop();
    el.dataset.ready = '1';

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      composer.dispose();
      scene.traverse((o) => {
        const mm = o as THREE.Mesh;
        mm.geometry?.dispose?.();
        const mats = Array.isArray(mm.material) ? mm.material : mm.material ? [mm.material] : [];
        mats.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (failed) return <HeroScene />;
  return <div ref={host} className="hero-gl-host" role="img" aria-label="3D render: a detailed Omani coastal process plant at dusk – steel structures, columns with platforms and ladders, smoking stacks in lattice towers, pipe racks, a tank farm, a flare, a cooling tower, a solar field and wind turbines" />;
}
