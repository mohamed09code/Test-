import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { MAX_SPEED, type CamMode, type Input } from '@ac/shared';

const FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);

export function createVehicle(R: typeof RAPIER, world: RAPIER.World, [sx, sz, yaw = 0]: number[]) {
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(sx, 1.2, sz)
    .setRotation(new THREE.Quaternion().setFromAxisAngle(UP, yaw)).setCanSleep(false).setAngularDamping(0.6));
  world.createCollider(R.ColliderDesc.cuboid(0.9, 0.35, 2).setMass(1200), body);
  const ctl = world.createVehicleController(body);
  [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]].forEach(([x, z], i) => {
    ctl.addWheel({ x, y: -0.1, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, 0.35, 0.34);
    ctl.setWheelSuspensionStiffness(i, 30);
    ctl.setWheelSuspensionCompression(i, 3);
    ctl.setWheelSuspensionRelaxation(i, 5);
    ctl.setWheelMaxSuspensionForce(i, 30000);
  });

  const mesh = new THREE.Group();
  const part = (w: number, h: number, d: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(0, y, z); mesh.add(m);
  };
  const tail = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2010, emissiveIntensity: 0.3 });
  part(1.8, 0.55, 4, 0.05, 0, new THREE.MeshPhysicalMaterial({ color: 0xb3122e, metalness: 0.6, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }));
  part(1.6, 0.55, 1.9, 0.6, -0.25, new THREE.MeshStandardMaterial({ color: 0x0b1a24, roughness: 0.05, metalness: 0.9 }));
  part(1.6, 0.15, 0.06, 0.12, -2.01, tail);
  part(1.5, 0.12, 0.06, 0.1, 2.01, new THREE.MeshStandardMaterial({ emissive: 0xfff2cc, emissiveIntensity: 3 }));
  const tyre = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 14).rotateZ(Math.PI / 2);
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const wheels = [0, 1, 2, 3].map(() => { const w = new THREE.Mesh(tyre, rubber); mesh.add(w); return w; });

  let speed = 0;
  const v = new THREE.Vector3(), f = new THREE.Vector3();
  const step = (input: Input, dt: number) => {
    const l = body.linvel(), r = body.rotation();
    speed = v.set(l.x, l.y, l.z).dot(f.copy(FWD).applyQuaternion(mesh.quaternion.set(r.x, r.y, r.z, r.w)));
    const reversing = input.brake > 0 && speed < 0.5;
    const force = reversing ? -2500 : speed < MAX_SPEED * 0.8 ? input.gas * (input.nitro ? 7000 : 4000) : 0;
    const angle = (-input.steer * 0.55) / (1 + Math.abs(speed) / 25);
    for (let i = 0; i < 4; i++) {
      const rear = i > 1;
      ctl.setWheelSteering(i, rear ? 0 : angle);
      ctl.setWheelEngineForce(i, rear ? force : 0);
      ctl.setWheelBrake(i, input.brake && !reversing ? 35 : input.drift && rear ? 15 : 0);
      ctl.setWheelFrictionSlip(i, input.drift && rear ? 1 : 3);
    }
    tail.emissiveIntensity = input.brake ? 3 : 0.3;
    ctl.updateVehicle(dt);
  };
  const sync = () => {
    const t = body.translation(), r = body.rotation();
    mesh.position.set(t.x, t.y, t.z); mesh.quaternion.set(r.x, r.y, r.z, r.w);
    wheels.forEach((w, i) => {
      const p = ctl.wheelChassisConnectionPointCs(i)!;
      w.position.set(p.x, p.y - (ctl.wheelSuspensionLength(i) ?? 0.35), p.z);
      w.quaternion.setFromAxisAngle(UP, ctl.wheelSteering(i) ?? 0);
    });
  };
  const reset = () => { // flip recovery: keep heading, stand the car up
    const t = body.translation(), h = FWD.clone().applyQuaternion(mesh.quaternion), zero = { x: 0, y: 0, z: 0 };
    body.setTranslation({ x: t.x, y: 1.5, z: t.z }, true);
    body.setRotation(new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(h.x, h.z)), true);
    body.setLinvel(zero, true); body.setAngvel(zero, true);
  };
  return { mesh, step, sync, reset, get speed() { return speed; } };
}

export function createCameraRig(camera: THREE.PerspectiveCamera) {
  const goal = new THREE.Vector3(), look = new THREE.Vector3(), m = new THREE.Matrix4(), rot = new THREE.Quaternion();
  return (mode: CamMode, pos: THREE.Vector3, q: THREE.Quaternion, dt: number, t: number) => {
    const [x, y, z] = { chase: [0, 3, -8], hood: [0, 1, 0.8], cinematic: [Math.sin(t / 5) * 11, 4, Math.cos(t / 5) * 11] }[mode];
    goal.set(x, y, z).applyQuaternion(q).add(pos);
    camera.position.lerp(goal, mode === 'hood' ? 1 : 1 - Math.exp(-6 * dt));
    look.set(0, 1, mode === 'cinematic' ? 0 : 8).applyQuaternion(q).add(pos);
    camera.quaternion.slerp(rot.setFromRotationMatrix(m.lookAt(camera.position, look, UP)), 1 - Math.exp(-12 * dt));
  };
}
