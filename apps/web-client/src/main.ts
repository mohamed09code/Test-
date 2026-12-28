import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { CamMode, City, Input, Snapshot, Tier } from '@ac/shared';
import { createWorld } from './render';
import { createVehicle, createCameraRig } from './vehicle';
import { bindHud, drawRadar } from './hud';
import * as game from './store';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const tier = $<HTMLSelectElement>('tier');
tier.value = /iPhone|Android/.test(navigator.userAgent) ? 'low' : 'mid';
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b => (b.onclick = () => start(b.dataset.mode!, tier.value as Tier)));

async function start(mode: string, quality: Tier) {
  $('menu').hidden = true;
  const city: City | null = await fetch('city.json').then(r => r.json()).catch(() => null);
  await RAPIER.init();
  game.load(); game.state.mode = mode;
  const w = createWorld($<HTMLCanvasElement>('game'), quality, city);
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  physics.createCollider(RAPIER.ColliderDesc.cuboid(3000, 0.5, 3000).setTranslation(0, -0.5, 0));
  for (const b of w.blocks) physics.createCollider(RAPIER.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2)
    .setTranslation(b.x, b.h / 2, b.z).setRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }));
  const car = createVehicle(RAPIER, physics, w.spawn);
  w.scene.add(car.mesh);

  // Opening fly-over, tap to skip
  const [sx, sz] = w.spawn;
  const path = new THREE.CatmullRomCurve3([[200, 90, -260], [130, 55, -60], [-60, 35, 40], [0, 4, -9]].map(([x, y, z]) => new THREE.Vector3(x + sx, y, z + sz)));
  let intro = 0;
  addEventListener('pointerdown', () => (intro = 1), { once: true });

  const input: Input = { steer: 0, gas: 0, brake: 0, drift: false, nitro: false };
  const cams: CamMode[] = ['chase', 'hood', 'cinematic'];
  let cam = 0, msg = '';
  bindHud(input, k => {
    if (k === 'cam') cam = (cam + 1) % cams.length;
    else if (k === 'flip') car.reset();
    else if (k === 'use') { // demo of the risk economy
      if (game.state.stash.electronics) msg = `Deal: ${game.sell('electronics')}`;
      else msg = game.buy('electronics') ? 'Bought a crate, tap again to sell' : 'Not enough cash';
      game.save();
    } else msg = 'Weapons are not wired yet';
  });
  const key = (on: boolean) => (e: KeyboardEvent) => {
    if (e.code === 'KeyW') input.gas = +on;
    if (e.code === 'KeyS') input.brake = +on;
    if (e.code === 'KeyA') input.steer = on ? -1 : 0;
    if (e.code === 'KeyD') input.steer = on ? 1 : 0;
    if (e.code === 'Space') input.drift = on;
  };
  addEventListener('keydown', key(true)); addEventListener('keyup', key(false));

  const others = new Map<string, THREE.Object3D>();
  let ws: WebSocket | undefined;
  if (mode === 'online') {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(new URLSearchParams(location.search).get('server') ?? `${scheme}://${location.hostname}:2567`);
    ws.onerror = () => (msg = 'Server unreachable');
    ws.onmessage = e => {
      const s: Snapshot = JSON.parse(e.data);
      let m = others.get(s.id!);
      if (s.gone) { if (m) w.scene.remove(m); others.delete(s.id!); return; }
      if (!m) { m = car.mesh.clone(); others.set(s.id!, m); w.scene.add(m); }
      m.position.fromArray(s.p); m.quaternion.fromArray(s.q);
    };
  }

  $('hud').hidden = false;
  const rig = createCameraRig(w.camera);
  const radar = $<HTMLCanvasElement>('radar').getContext('2d')!;
  const heading = new THREE.Vector3();
  let last = performance.now(), acc = 0, sent = 0;
  w.renderer.setAnimationLoop(now => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now; acc += dt;
    const s = game.state, boosting = input.nitro && s.stamina > 0;
    while (acc >= 1 / 60) { car.step({ ...input, nitro: boosting }, 1 / 60); physics.step(); acc -= 1 / 60; }
    car.sync(); game.tick(dt); w.update(now / 1000);
    s.stamina = Math.min(100, Math.max(0, s.stamina + dt * (input.nitro ? -20 : 10)));
    const { position: p, quaternion: q } = car.mesh;
    if (intro < 1) {
      intro = Math.min(1, intro + dt / 9);
      path.getPoint(intro, w.camera.position); w.camera.lookAt(p);
    } else rig(cams[cam], p, q, dt, now / 1000);
    if (ws?.readyState === WebSocket.OPEN && now - sent > 100) { sent = now; ws.send(JSON.stringify({ p: p.toArray(), q: q.toArray() })); }
    heading.set(0, 0, 1).applyQuaternion(q);
    drawRadar(radar, p, Math.atan2(heading.x, heading.z), w.blocks);
    $('stats').textContent = `${s.cash} DA  ${'★'.repeat(game.wanted())}  Stamina ${Math.round(s.stamina)}  ${Math.round(Math.abs(car.speed) * 3.6)} km/h  ${intro < 1 ? 'Tap to skip' : msg}  ${city?.attribution ?? ''}`;
    w.renderer.render(w.scene, w.camera);
  });
}
