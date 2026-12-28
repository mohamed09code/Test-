import RAPIER from '@dimforge/rapier3d-compat';
import { createVehicle } from './src/vehicle';
await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
world.createCollider(RAPIER.ColliderDesc.cuboid(500, 0.5, 500).setTranslation(0, -0.5, 0));
const car = createVehicle(RAPIER, world, [0, 0]);
for (let i = 0; i < 240; i++) { car.step({ steer: 0, gas: i > 60 ? 1 : 0, brake: 0, drift: false, nitro: false }, 1 / 60); world.step(); car.sync(); }
const p = car.mesh.position;
console.log(`smoke: z=${p.z.toFixed(1)} m, y=${p.y.toFixed(2)} m, ${(car.speed * 3.6).toFixed(0)} km/h`);
if (!(p.z > 5 && p.y > 0.2 && p.y < 1.5)) throw new Error('vehicle physics smoke test failed');
