// 3D "blueprint" model of the green ammonia plant, assembled piece by piece and free to orbit 360°.
// Equipment, tags and connections follow the project's Aspen HYSYS flowsheet (X-100 ASU, Electro-100,
// K-100/101/102 with intercoolers, CRV-100/101/102 converters, X-102 separator, TEE-100 purge, RCY-1 recycle).
// The arrangement is illustrative (not to scale); refrigerated storage is a plant addition outside the HYSYS model.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

type Area = 'n2' | 'h2' | 'comp' | 'loop' | 'sep';
interface Equip {
  tag: string;
  name: string;
  area: Area;
  kind: 'column' | 'coldbox' | 'hx' | 'compressor' | 'converter' | 'vessel' | 'mixer' | 'electrolyser' | 'tank' | 'stack' | 'tee' | 'pump';
  at: [number, number]; // x, z on plot (m)
  size?: number[];
}

export const AREAS: { key: Area; label: string; step: string }[] = [
  { key: 'n2', label: 'Air separation → N₂', step: 'Air is separated in X-100; nitrogen is cooled in E-100.' },
  { key: 'h2', label: 'Electrolysis → H₂', step: 'Electro-100 splits demineralised water; X-101 dries the hydrogen, E-101 cools it.' },
  { key: 'comp', label: 'Syngas compression', step: 'MIX-100 blends N₂ + 3 H₂; K-100/101/102 compress it with intercoolers E-102/106/107.' },
  { key: 'loop', label: 'Haber–Bosch loop', step: 'Three converters CRV-100/101/102 with inter-bed coolers E-104/105; recycle via RCY-1 and E-108.' },
  { key: 'sep', label: 'Separation & storage', step: 'X-102 condenses ammonia, E-109 chills the product, TEE-100 purges inerts; NH₃ goes to storage.' },
];

const EQUIP: Equip[] = [
  { tag: 'X-100', name: 'Air separation unit (column)', area: 'n2', kind: 'column', at: [-34, -16], size: [1.8, 24] },
  { tag: 'X-100', name: 'ASU cold box', area: 'n2', kind: 'coldbox', at: [-28.5, -16], size: [4, 12, 4] },
  { tag: 'E-100', name: 'Nitrogen cooler', area: 'n2', kind: 'hx', at: [-22, -16] },
  { tag: 'Electro-100', name: 'Alkaline electrolyser stacks', area: 'h2', kind: 'electrolyser', at: [-22, 16] },
  { tag: 'E-103', name: 'Feed-water heater', area: 'h2', kind: 'hx', at: [-6, 20] },
  { tag: 'X-101', name: 'H₂ / water separator', area: 'h2', kind: 'vessel', at: [-4, 12], size: [1.1, 6] },
  { tag: 'E-101', name: 'Hydrogen cooler', area: 'h2', kind: 'hx', at: [-14, 8] },
  { tag: 'MIX-100', name: 'Syngas mixer (N₂ + H₂)', area: 'comp', kind: 'mixer', at: [-27, 0] },
  { tag: 'K-100', name: 'Syngas compressor, stage 1', area: 'comp', kind: 'compressor', at: [-21, 0] },
  { tag: 'E-102', name: 'Intercooler 1', area: 'comp', kind: 'hx', at: [-16, 0] },
  { tag: 'K-101', name: 'Syngas compressor, stage 2', area: 'comp', kind: 'compressor', at: [-11, 0] },
  { tag: 'E-106', name: 'Intercooler 2', area: 'comp', kind: 'hx', at: [-6, 0] },
  { tag: 'K-102', name: 'Syngas compressor, stage 3', area: 'comp', kind: 'compressor', at: [-1, 0] },
  { tag: 'E-107', name: 'Loop feed cooler', area: 'comp', kind: 'hx', at: [4, 0] },
  { tag: 'MIX-101', name: 'Loop mixer (fresh + recycle)', area: 'loop', kind: 'mixer', at: [8.5, 0] },
  { tag: 'CRV-100', name: 'Ammonia converter, bed 1', area: 'loop', kind: 'converter', at: [12.5, 0], size: [1.5, 11] },
  { tag: 'E-104', name: 'Inter-bed cooler 1', area: 'loop', kind: 'hx', at: [16.5, 0] },
  { tag: 'CRV-101', name: 'Ammonia converter, bed 2', area: 'loop', kind: 'converter', at: [20.5, 0], size: [1.5, 11] },
  { tag: 'E-105', name: 'Inter-bed cooler 2', area: 'loop', kind: 'hx', at: [24.5, 0] },
  { tag: 'CRV-102', name: 'Ammonia converter, bed 3', area: 'loop', kind: 'converter', at: [28.5, 0], size: [1.5, 11] },
  { tag: 'E-108', name: 'Recycle cooler', area: 'loop', kind: 'hx', at: [18, -10] },
  { tag: 'RCY-1', name: 'Recycle compressor (loop circulator)', area: 'loop', kind: 'pump', at: [24, -10] },
  { tag: 'X-102', name: 'Ammonia separator', area: 'sep', kind: 'vessel', at: [34, 0], size: [1.4, 9] },
  { tag: 'E-109', name: 'Product chiller', area: 'sep', kind: 'hx', at: [34, 7] },
  { tag: 'TEE-100', name: 'Purge split', area: 'sep', kind: 'tee', at: [33, -10] },
  { tag: 'PURGE', name: 'Purge vent stack', area: 'sep', kind: 'stack', at: [37, -14], size: [0.35, 20] },
  { tag: 'TK-401', name: 'Refrigerated NH₃ storage (plant addition)', area: 'sep', kind: 'tank', at: [42, 12], size: [4.5, 9] },
  { tag: 'TK-402', name: 'Refrigerated NH₃ storage (plant addition)', area: 'sep', kind: 'tank', at: [42, 24], size: [4.5, 9] },
];

// Process connections (tag → tag), drawn as orthogonal pipe runs via the rack height.
const LINES: [string, string, Area][] = [
  ['X-100', 'E-100', 'n2'], ['E-100', 'MIX-100', 'n2'],
  ['Electro-100', 'X-101', 'h2'], ['E-103', 'Electro-100', 'h2'], ['X-101', 'E-101', 'h2'], ['E-101', 'MIX-100', 'h2'],
  ['MIX-100', 'K-100', 'comp'], ['K-100', 'E-102', 'comp'], ['E-102', 'K-101', 'comp'], ['K-101', 'E-106', 'comp'], ['E-106', 'K-102', 'comp'], ['K-102', 'E-107', 'comp'], ['E-107', 'MIX-101', 'comp'],
  ['MIX-101', 'CRV-100', 'loop'], ['CRV-100', 'E-104', 'loop'], ['E-104', 'CRV-101', 'loop'], ['CRV-101', 'E-105', 'loop'], ['E-105', 'CRV-102', 'loop'], ['CRV-102', 'X-102', 'loop'],
  ['X-102', 'TEE-100', 'sep'], ['TEE-100', 'RCY-1', 'loop'], ['RCY-1', 'E-108', 'loop'], ['E-108', 'MIX-101', 'loop'], ['TEE-100', 'PURGE', 'sep'],
  ['X-102', 'E-109', 'sep'], ['E-109', 'TK-401', 'sep'], ['E-109', 'TK-402', 'sep'],
];

const AREA_ORDER: Area[] = ['n2', 'h2', 'comp', 'loop', 'sep'];

function palette() {
  const dark = document.documentElement.getAttribute('data-theme') !== 'light';
  return dark
    ? { bg: 0x061a36, line: 0xbfe6ff, face: 0x2f86ff, faceOp: 0.1, grid: 0x2a5a8f, gridMinor: 0x163a66, pipe: 0x7fd0ff, accent: 0xffc965, label: '#e8f5ff' }
    : { bg: 0x0d4a96, line: 0xffffff, face: 0x9fd0ff, faceOp: 0.12, grid: 0x5d8fcf, gridMinor: 0x2f6bb8, pipe: 0xd8f0ff, accent: 0xffd27a, label: '#ffffff' };
}

/** Builds one equipment item as a group of blueprint edges + faint faces. Returns group and its height. */
function buildEquip(e: Equip, P: ReturnType<typeof palette>): { g: THREE.Group; h: number } {
  const g = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: P.line, transparent: true, opacity: 0.95 });
  const faceMat = new THREE.MeshBasicMaterial({ color: P.face, transparent: true, opacity: P.faceOp, depthWrite: false, side: THREE.DoubleSide });
  const add = (geo: THREE.BufferGeometry, pos: [number, number, number], rot?: [number, number, number], thr = 1) => {
    const m = new THREE.Mesh(geo, faceMat);
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, thr), lineMat);
    for (const o of [m, l]) {
      o.position.set(...pos);
      if (rot) o.rotation.set(...rot);
      g.add(o);
    }
  };
  const cyl = (r: number, h: number, seg = 14) => new THREE.CylinderGeometry(r, r, h, seg, 1, true);
  const ring = (r: number, y: number) => add(new THREE.TorusGeometry(r, 0.05, 3, 20), [0, y, 0], [Math.PI / 2, 0, 0], 30);
  let h = 2;
  switch (e.kind) {
    case 'column': {
      const [r, hh] = e.size!;
      h = hh;
      add(cyl(r, hh), [0, hh / 2, 0]);
      add(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, hh, 0]);
      for (let y = 4; y < hh; y += 5) ring(r + 0.5, y);
      add(new THREE.BoxGeometry(0.4, hh, 0.05), [r + 0.35, hh / 2, 0], undefined, 30);
      break;
    }
    case 'coldbox': {
      const [w, hh, d] = e.size!;
      h = hh;
      add(new THREE.BoxGeometry(w, hh, d, 1, 4, 1), [0, hh / 2, 0]);
      break;
    }
    case 'hx': {
      h = 2.4;
      add(cyl(0.65, 4.2, 12), [0, 1.6, 0], [0, 0, Math.PI / 2]);
      add(new THREE.SphereGeometry(0.65, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), [2.1, 1.6, 0], [0, 0, -Math.PI / 2]);
      add(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 12), [-2.15, 1.6, 0], [0, 0, Math.PI / 2]);
      for (const x of [-1.3, 1.3]) add(new THREE.BoxGeometry(0.3, 1, 1.1), [x, 0.5, 0], undefined, 30);
      add(cyl(0.18, 0.6, 8), [-1, 2.45, 0]);
      add(cyl(0.18, 0.6, 8), [1, 2.45, 0]);
      break;
    }
    case 'compressor': {
      h = 2.6;
      add(new THREE.BoxGeometry(4.6, 0.35, 2), [0, 0.18, 0], undefined, 30);
      add(cyl(0.85, 2, 14), [-0.9, 1.3, 0], [0, 0, Math.PI / 2]);
      add(new THREE.BoxGeometry(1.5, 1.4, 1.3), [1.3, 1.05, 0], undefined, 30);
      add(cyl(0.25, 1.1, 8), [-0.9, 2.4, 0]);
      add(cyl(0.1, 0.8, 6), [0.3, 1.3, 0], [0, 0, Math.PI / 2]);
      break;
    }
    case 'converter':
    case 'vessel': {
      const [r, hh] = e.size!;
      h = hh + 1.2;
      add(cyl(r, hh), [0, hh / 2 + 1.2, 0]);
      add(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, hh + 1.2, 0]);
      add(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [0, 1.2, 0]);
      for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) add(new THREE.BoxGeometry(0.15, 1.2, 0.15), [Math.cos(a) * r * 0.8, 0.6, Math.sin(a) * r * 0.8], undefined, 30);
      if (e.kind === 'converter') {
        ring(r + 0.45, hh * 0.45 + 1.2);
        ring(r + 0.45, hh * 0.85 + 1.2);
      }
      break;
    }
    case 'mixer':
    case 'tee': {
      h = 1.6;
      add(cyl(0.45, 1.6, 10), [0, 0.8, 0]);
      add(cyl(0.3, 1.6, 8), [0, 1.1, 0], [0, 0, Math.PI / 2]);
      break;
    }
    case 'pump': {
      h = 1.8;
      add(new THREE.BoxGeometry(3, 0.3, 1.4), [0, 0.15, 0], undefined, 30);
      add(cyl(0.6, 1.2, 12), [-0.6, 1, 0], [0, 0, Math.PI / 2]);
      add(new THREE.BoxGeometry(1, 1, 1), [0.8, 0.8, 0], undefined, 30);
      break;
    }
    case 'electrolyser': {
      h = 3;
      add(new THREE.BoxGeometry(26, 6, 14, 1, 1, 1), [0, 3, 0], undefined, 30); // hall outline
      for (let k = 0; k < 4; k++) {
        const z = -4.5 + k * 3;
        add(new THREE.BoxGeometry(18, 1.8, 1.4, 12, 1, 1), [0, 1.2, z]);
        add(cyl(0.35, 18, 8), [0, 2.5, z], [0, 0, Math.PI / 2]);
      }
      break;
    }
    case 'tank': {
      const [r, hh] = e.size!;
      h = hh;
      add(cyl(r, hh, 20), [0, hh / 2, 0]);
      add(cyl(r + 0.6, hh * 0.6, 20), [0, hh * 0.3, 0]);
      add(new THREE.SphereGeometry(r, 20, 4, 0, Math.PI * 2, 0, Math.PI / 6), [0, hh - r * Math.cos(Math.PI / 6) + 0.01, 0]);
      for (let y = 2; y < hh; y += 2.5) ring(r + 0.02, y);
      break;
    }
    case 'stack': {
      const [r, hh] = e.size!;
      h = hh;
      add(cyl(r, hh, 8), [0, hh / 2, 0]);
      add(cyl(r * 2.2, 0.6, 8), [0, hh, 0]);
      for (const a of [0, 2.1, 4.2]) {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, hh * 0.7, 0), new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5)]);
        g.add(new THREE.LineSegments(geo, lineMat));
      }
      break;
    }
  }
  return { g, h };
}

function makeLabel(text: string, color: string, accent = false): THREE.Sprite {
  const c = document.createElement('canvas');
  const s = 2;
  c.width = 256 * s;
  c.height = 64 * s;
  const x = c.getContext('2d')!;
  x.scale(s, s);
  x.font = '600 26px "Inter Variable", Inter, system-ui, sans-serif';
  const w = Math.min(240, x.measureText(text).width + 24);
  x.fillStyle = accent ? 'rgba(255,201,101,0.18)' : 'rgba(4,20,44,0.55)';
  x.strokeStyle = accent ? 'rgba(255,201,101,0.9)' : 'rgba(191,230,255,0.7)';
  x.lineWidth = 1.5;
  const r = 14;
  const ox = (256 - w) / 2;
  x.beginPath();
  x.roundRect(ox, 12, w, 40, r);
  x.fill();
  x.stroke();
  x.fillStyle = accent ? '#ffd98a' : color;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
  sp.scale.set(8.4, 2.1, 1);
  sp.renderOrder = 10;
  return sp;
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export default function Plant3D() {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ replay: () => void; setSpin: (on: boolean) => void; focus: (a: Area | null) => void } | null>(null);
  const [stage, setStage] = useState(0);
  const [spin, setSpin] = useState(true);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<{ tag: string; name: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      setFailed(true);
      return;
    }
    const P = palette();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(P.bg, 1);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(P.bg, 90, 190);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
    camera.position.set(57, 45, 63);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(4, 3, 2);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = !reduce;
    controls.autoRotateSpeed = 0.6;
    controls.minDistance = 35;
    controls.maxDistance = 150;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.enablePan = false;

    // ground: blueprint grid + plot boundary + area pads
    const grid = new THREE.GridHelper(140, 70, P.grid, P.gridMinor);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    scene.add(grid);
    const boundary = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(100, 0.01, 64)), new THREE.LineDashedMaterial({ color: P.line, dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.6 }));
    boundary.computeLineDistances();
    boundary.position.set(4, 0.02, 4);
    scene.add(boundary);

    // pipe rack along z = -5
    const rack = new THREE.Group();
    const rackMat = new THREE.LineBasicMaterial({ color: P.line, transparent: true, opacity: 0.5 });
    const rp: THREE.Vector3[] = [];
    for (let x = -30; x <= 36; x += 6) {
      rp.push(new THREE.Vector3(x, 0, -5.5), new THREE.Vector3(x, 6, -5.5), new THREE.Vector3(x, 0, -3.5), new THREE.Vector3(x, 6, -3.5), new THREE.Vector3(x, 6, -5.5), new THREE.Vector3(x, 6, -3.5), new THREE.Vector3(x, 4.5, -5.5), new THREE.Vector3(x, 4.5, -3.5));
    }
    for (const y of [4.5, 6]) for (const z of [-5.5, -3.5]) rp.push(new THREE.Vector3(-30, y, z), new THREE.Vector3(36, y, z));
    rack.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rp), rackMat));
    scene.add(rack);

    // equipment
    const items: { e: Equip; g: THREE.Group; label: THREE.Sprite; h: number; start: number; from: THREE.Vector3 }[] = [];
    const byTag = new Map<string, { x: number; z: number; h: number }>();
    const order = [...EQUIP].sort((a, b) => AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area));
    order.forEach((e, k) => {
      const { g, h } = buildEquip(e, P);
      g.position.set(e.at[0], 0, e.at[1]);
      g.userData = { tag: e.tag, name: e.name };
      scene.add(g);
      const label = makeLabel(e.tag, P.label, e.kind === 'tank' || e.tag.startsWith('CRV'));
      label.position.set(e.at[0], h + 2.2, e.at[1]);
      scene.add(label);
      const ang = k * 2.39996;
      items.push({ e, g, label, h, start: reduce ? -1 : 0.25 + k * 0.16, from: new THREE.Vector3(Math.cos(ang) * 30, 26 + (k % 5) * 4, Math.sin(ang) * 30) });
      if (!byTag.has(e.tag)) byTag.set(e.tag, { x: e.at[0], z: e.at[1], h });
    });

    // pipes: orthogonal runs at an elevation per area, drawn progressively
    const pipeMat = new THREE.LineBasicMaterial({ color: P.pipe, transparent: true, opacity: 1 });
    const flowMat = new THREE.PointsMaterial({ color: P.accent, size: 0.95, transparent: true, opacity: 0.95 });
    const elev: Record<Area, number> = { n2: 5.2, h2: 4.6, comp: 3, loop: 6, sep: 5 };
    const pipes: { line: THREE.Line; count: number; start: number; curve: THREE.CurvePath<THREE.Vector3> }[] = [];
    const tAssembled = reduce ? 0 : 0.25 + order.length * 0.16 + 0.8;
    LINES.forEach(([a, b, area], k) => {
      const A = byTag.get(a)!;
      const B = byTag.get(b)!;
      const y = elev[area] + (k % 3) * 0.35;
      const pts = [
        new THREE.Vector3(A.x, Math.min(A.h, 2.2), A.z),
        new THREE.Vector3(A.x, y, A.z),
        new THREE.Vector3(B.x, y, A.z),
        new THREE.Vector3(B.x, y, B.z),
        new THREE.Vector3(B.x, Math.min(B.h, 2.2), B.z),
      ];
      const curve = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < pts.length - 1; i++) if (pts[i].distanceTo(pts[i + 1]) > 1e-3) curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const sampled = curve.getSpacedPoints(60);
      const geo = new THREE.BufferGeometry().setFromPoints(sampled);
      geo.setDrawRange(0, reduce ? sampled.length : 0);
      const line = new THREE.Line(geo, pipeMat);
      scene.add(line);
      pipes.push({ line, count: sampled.length, start: reduce ? -1 : tAssembled + k * 0.07, curve });
    });
    // flowing "molecules" along the pipes once assembled
    const flowN = pipes.length * 2;
    const flowGeo = new THREE.BufferGeometry();
    const flowPos = new Float32Array(flowN * 3);
    flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPos, 3));
    const flow = new THREE.Points(flowGeo, flowMat);
    flow.visible = false;
    scene.add(flow);
    let tFlowNow = reduce ? 0 : tAssembled + pipes.length * 0.07 + 0.6;

    // sizing
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // keep the whole plot in frame on narrow screens: hold ~66° horizontal view
      camera.fov = Math.min(68, Math.max(38, (2 * Math.atan(Math.tan((33 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI));
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // hover
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onMove = (ev: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(items.map((i) => i.g), true).find((h) => h.object instanceof THREE.Mesh);
      let o: THREE.Object3D | null = hit?.object ?? null;
      while (o && !o.userData.tag) o = o.parent;
      setHover(o ? { tag: o.userData.tag, name: o.userData.name, x: ev.clientX - r.left, y: ev.clientY - r.top } : null);
    };
    const onLeave = () => setHover(null);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    // animation loop (paused when off-screen or tab hidden)
    let t0 = performance.now();
    let visible = true;
    let raf = 0;
    let focus: Area | null = null;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    let lastStage = -1;
    function tick(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = (now - t0) / 1000;
      for (const it of items) {
        const p = it.start < 0 ? 1 : ease((t - it.start) / 0.9);
        it.g.position.set(it.e.at[0] + it.from.x * (1 - p), it.from.y * (1 - p), it.e.at[1] + it.from.z * (1 - p));
        it.g.rotation.y = (1 - p) * 1.6;
        const dim = focus && it.e.area !== focus ? 0.25 : 1;
        it.g.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.Material | undefined;
          if (m) m.opacity = (o instanceof THREE.LineSegments ? 0.95 : P.faceOp) * Math.min(1, p * 1.4) * dim + (o instanceof THREE.LineSegments ? 0 : 0);
        });
        (it.label.material as THREE.SpriteMaterial).opacity = (it.start < 0 ? 1 : ease((t - it.start - 0.7) / 0.5)) * (focus && it.e.area !== focus ? 0.15 : 1);
      }
      let drawn = 0;
      for (const pp of pipes) {
        const p = pp.start < 0 ? 1 : ease((t - pp.start) / 0.8);
        pp.line.geometry.setDrawRange(0, Math.floor(p * pp.count));
        if (p >= 1) drawn++;
      }
      if (t > tFlowNow) {
        flow.visible = true;
        for (let i = 0; i < flowN; i++) {
          const pp = pipes[i % pipes.length];
          const u = (t * 0.18 + i * 0.37) % 1;
          const v = pp.curve.getPointAt(u);
          flowPos[i * 3] = v.x;
          flowPos[i * 3 + 1] = v.y;
          flowPos[i * 3 + 2] = v.z;
        }
        flowGeo.attributes.position.needsUpdate = true;
      }
      // narrative stage = area currently assembling
      let s = 0;
      for (const it of items) if (it.start < 0 || t > it.start) s = Math.max(s, AREA_ORDER.indexOf(it.e.area));
      if (drawn === pipes.length) s = 5;
      if (s !== lastStage) {
        lastStage = s;
        setStage(s);
      }
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    const onVis = () => {
      if (!document.hidden && visible && !raf) raf = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(tick);

    api.current = {
      replay: () => {
        t0 = performance.now();
        const tA = 0.25 + items.length * 0.16 + 0.8;
        items.forEach((it, k) => (it.start = 0.25 + k * 0.16));
        pipes.forEach((pp, k) => (pp.start = tA + k * 0.07));
        tFlowNow = tA + pipes.length * 0.07 + 0.6;
        flow.visible = false;
      },
      setSpin: (on) => (controls.autoRotate = on),
      focus: (a) => (focus = a),
    };

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) {
          (mat as THREE.SpriteMaterial).map?.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const [focusArea, setFocusArea] = useState<Area | null>(null);
  const current = AREAS[Math.min(stage, AREAS.length - 1)];
  return (
    <div className="plant3d">
      <div className="plant3d-stage" ref={host} aria-label="Interactive 3D model of the green ammonia plant. Drag to rotate, scroll or pinch to zoom." role="img">
        {failed && <div className="plant3d-fallback">3D view needs WebGL, which this browser has turned off. The process flow diagram page shows the same plant in 2D.</div>}
        <div className="plant3d-caption">
          <span className="plant3d-step">{stage >= 5 ? 'Plant assembled' : `Step ${stage + 1} of 5`}</span>
          <b>{stage >= 5 ? 'Green ammonia plant · 400 kt/yr concept' : current.label}</b>
          <span>{stage >= 5 ? 'Drag to rotate 360°, scroll or pinch to zoom. Hover any item for its tag.' : current.step}</span>
        </div>
        {hover && (
          <div className="plant3d-tip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
            <b>{hover.tag}</b> {hover.name}
          </div>
        )}
        <div className="plant3d-controls">
          <button className="btn sm" onClick={() => api.current?.replay()}>
            ↻ Replay assembly
          </button>
          <button
            className="btn sm"
            onClick={() => {
              setSpin((s) => !s);
              api.current?.setSpin(!spin);
            }}
          >
            {spin ? '❚❚ Stop rotation' : '▶ Rotate'}
          </button>
        </div>
      </div>
      <div className="plant3d-legend">
        {AREAS.map((a, k) => (
          <button
            key={a.key}
            className={`plant3d-area${focusArea === a.key ? ' on' : ''}${stage >= k ? ' done' : ''}`}
            onClick={() => {
              const f = focusArea === a.key ? null : a.key;
              setFocusArea(f);
              api.current?.focus(f);
            }}
          >
            <span className="plant3d-n">{k + 1}</span>
            <span>
              <b>{a.label}</b>
              <small>{EQUIP.filter((e) => e.area === a.key).map((e) => e.tag).filter((v, i, arr) => arr.indexOf(v) === i).join(' · ')}</small>
            </span>
          </button>
        ))}
        <p className="tiny muted">Equipment and tags follow the project's Aspen HYSYS green ammonia flowsheet. Arrangement is illustrative and not to scale; the refrigerated storage tanks are a plant addition outside the simulation.</p>
      </div>
    </div>
  );
}
