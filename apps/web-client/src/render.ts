import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import type { Block, City, Tier } from '@ac/shared';

export const TIERS = {
  low: { dpr: 1.25, blocks: 1500, palms: 150, far: 600 },
  mid: { dpr: 1.5, blocks: 4000, palms: 400, far: 1000 },
  ultra: { dpr: 2, blocks: 10000, palms: 1200, far: 2000 },
};
const rand = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; // same city on every client

function grid(n: number): Block[] {
  const c = Math.ceil(Math.sqrt(n)), half = Math.floor(c / 2);
  return Array.from({ length: n }, (_, i) => ({ x: ((i % c) - half + 0.5) * 24, z: (Math.floor(i / c) - half) * 24, w: 14, d: 14, h: 6 + rand(i) * 14, yaw: 0 }));
}
function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const flag = () => texture(300, 200, c => {
  c.fillStyle = '#fff'; c.fillRect(0, 0, 300, 200);
  c.fillStyle = '#006233'; c.fillRect(0, 0, 150, 200);
  c.fillStyle = '#d21034';
  c.beginPath(); c.arc(150, 100, 50, Math.PI / 6, -Math.PI / 6); c.arc(162.07, 100, 40, -0.6747, 0.6747, true); c.fill();
  c.beginPath();
  for (let k = 0; k < 5; k++) { const a = Math.PI + k * Math.PI * 0.8; c.lineTo(179 + 29 * Math.cos(a), 100 + 29 * Math.sin(a)); }
  c.fill();
});
const sign = (ar: string, fr: string) => texture(512, 192, c => {
  c.fillStyle = '#0d3b66'; c.fillRect(0, 0, 512, 192);
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = '64px serif'; c.direction = 'rtl'; c.fillText(ar, 256, 80);
  c.font = 'bold 38px sans-serif'; c.direction = 'ltr'; c.fillText(fr, 256, 155);
});

export function createWorld(canvas: HTMLCanvasElement, tier: Tier, city: City | null) {
  const q = TIERS[tier];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.dpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.5;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc9b8a6, q.far * 0.4, q.far);
  const camera = new THREE.PerspectiveCamera(65, 1, 0.3, q.far);

  // Rayleigh sky at golden hour, baked once as the PBR reflection probe
  const sun = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(80), 2.2);
  const sky = new Sky(); sky.scale.setScalar(10000);
  const u = sky.material.uniforms;
  u.turbidity.value = 6; u.rayleigh.value = 2.5; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(sun);
  const probe = new THREE.Scene(); probe.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(probe).texture;
  scene.add(sky);
  const light = new THREE.DirectionalLight(0xffd2a1, 2.5); light.position.copy(sun).multiplyScalar(100);
  scene.add(light, new THREE.HemisphereLight(0xbfd9ff, 0x6b5a48, 0.6));

  const spawn = city?.spawn ?? [0, 0];
  const [sx, sz] = spawn;
  const far = (b: Block) => Math.hypot(b.x - sx, b.z - sz);
  const blocks = (city ? Object.values(city.chunks).flat() : grid(q.blocks)).sort((a, b) => far(a) - far(b)).slice(0, q.blocks);

  const o = new THREE.Object3D();
  const instances = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, place: (i: number) => void) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    scene.add(m); return m;
  };
  const pbr = (color: number, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), pbr(0x26292e, 0.35)); // wet asphalt
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const walls = instances(new THREE.BoxGeometry(), pbr(0xffffff), blocks.length, i => {
    const b = blocks[i]; o.position.set(b.x, b.h / 2, b.z); o.rotation.y = b.yaw; o.scale.set(b.w, b.h, b.d);
  });
  const plaster = [0xf2efe6, 0xe9e2d0, 0xfafaf7, 0xdcc7a8].map(c => new THREE.Color(c));
  blocks.forEach((_, i) => walls.setColorAt(i, plaster[i % 4]));

  const palms = city?.palms.slice(0, q.palms) ?? Array.from({ length: q.palms }, (_, i) => [i % 2 ? 4.6 : -4.6, (Math.floor(i / 2) - q.palms / 4) * 12]);
  instances(new THREE.CylinderGeometry(0.15, 0.25, 5, 6), pbr(0x7a5a3a), palms.length, i => o.position.set(palms[i][0], 2.5, palms[i][1]));
  instances(new THREE.ConeGeometry(2, 0.9, 7), pbr(0x2f6b35), palms.length, i => o.position.set(palms[i][0], 5.2, palms[i][1]));

  const roofs = blocks.filter((_, i) => i % 12 === 0);
  instances(new THREE.CylinderGeometry(0.05, 0.05, 3, 5), pbr(0xbbbbbb, 0.4, 0.8), roofs.length, i => o.position.set(roofs[i].x, roofs[i].h + 1.5, roofs[i].z));
  const time = { value: 0 };
  const cloth = new THREE.MeshStandardMaterial({ map: flag(), side: THREE.DoubleSide, roughness: 0.9 });
  cloth.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 4.0 - uT * 5.0) * 0.15 * position.x;');
  };
  instances(new THREE.PlaneGeometry(2.4, 1.6, 16, 1).translate(1.2, 0, 0), cloth, roofs.length, i => o.position.set(roofs[i].x, roofs[i].h + 2.2, roofs[i].z));

  [['ساحة الشهداء', 'Place des Martyrs'], ['شارع ديدوش مراد', 'Rue Didouche Mourad'], ['الجزائر العاصمة', 'Alger Centre  ⴰⵣⵓⵍ']].forEach(([ar, fr], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), new THREE.MeshBasicMaterial({ map: sign(ar, fr) }));
    m.position.set(sx + 4.5, 3, sz + 18 + i * 30); m.rotation.y = Math.PI; scene.add(m);
  });

  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  return { renderer, scene, camera, blocks, spawn, update: (t: number) => { time.value = t; } };
}
