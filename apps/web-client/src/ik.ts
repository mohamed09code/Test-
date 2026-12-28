import * as THREE from 'three';

export type PlayerState = 'apartment' | 'foot' | 'cover' | 'aim' | 'driving';
const NEXT: Record<PlayerState, PlayerState[]> = { apartment: ['foot'], foot: ['apartment', 'cover', 'aim', 'driving'], cover: ['foot', 'aim'], aim: ['foot', 'cover'], driving: ['foot'] };
export const canEnter = (from: PlayerState, to: PlayerState) => NEXT[from].includes(to);

/** Analytic two-bone IK (feet on stairs, hands on wheel or weapon). Bones rest along -Y; returns world rotations. */
export function solveTwoBone(root: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3, a: number, b: number) {
  const dir = target.clone().sub(root);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 1e-4, a + b - 1e-4);
  dir.normalize();
  const axis = dir.clone().cross(pole.clone().sub(root)).normalize();
  const angle = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const mid = dir.clone().applyAxisAngle(axis, angle).multiplyScalar(a).add(root);
  const end = dir.multiplyScalar(d).add(root);
  const aim = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize());
  return { mid, upper: aim(root, mid), lower: aim(mid, end) };
}
