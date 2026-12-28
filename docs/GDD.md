# ALGIERS: CHRONICLES

An original open-world action game set in Algiers, with its own story, names, art and HUD.

## Run it from your iPhone
1. Put this folder in a GitHub repo (branch `main`); include the hidden `.github` folder.
2. Once: Settings → Pages → Source: GitHub Actions.
3. Every push builds on GitHub's servers. Play at the Pages URL in Safari, in landscape.
4. To edit, use GitHub Codespaces in Safari. The online server needs its own host (`?server=wss://…`).

On a PC: `./setup.sh` or `.\setup.ps1`, then `npm run map`, then `npm run dev`. Phone on the same Wi-Fi: open `http://PC-IP:5173`.

## Mobile tier vs PC/server tier
| Pillar | iPhone 11 Safari | PC / server | In this build |
|---|---|---|---|
| Instancing, PBR, ACES, Rayleigh sky, quaternions | yes | yes | yes |
| Emission | lamps, signs | + lit windows, strobes, bloom | lamps only |
| Inverse kinematics | feet, hands | full body | solver only |
| Ray tracing | sky probe, later SSR | WebGPU RT or UE5 Lumen | probe only |
| Volumetric light | up to 4 cones | raymarched god-rays | no |
| Motion blur | off by default | velocity-based, toggle | no |
| Subdivision | none: bake normals | Blender high-poly source | no |
| Feather groom | alpha cards | groom in DCC, bake to cards | no |
| World streaming | one district | chunked world | one district |
| Anti-cheat | never trust the client | authoritative simulation | speed check |

The UE5/C++ tier would be a separate PC client sharing the map data and server protocol.

## World and systems
- Boot: fly-over of bay, corniche, Casbah and hills → menu (mode, save slot, quality, audio, control calibration).
- Spawn: protagonist's apartment with wardrobe, barber mirror, stash safe, mission phone, door to the street.
- Factions: Port (smuggling), Heights (garages), Centre (information). Reputation from -100 to 100 changes prices and missions.
- Missions as data: trigger, camera shots, objectives, rewards, heat.
- Heat: 0–100 shown as 0–5 stars, decays over time. The police force, factions and brands are fictional.
- Contraband: abstract crates; risk tier sets margin, bust chance and heat.
- Garage: paint, engine, grip and suspension presets mapped to `vehicle.ts`.
- Online: lobbies of 16, 10–20 Hz snapshots with interpolation, WebRTC proximity voice, server-owned economy. Colyseus is the upgrade path from the `ws` stub.

## Identity and rights
Have a native speaker check Arabic and Tifinagh signage. The flag is never damageable or a target. Keep the OpenStreetMap credit visible (ODbL). Check rights for monuments, music and fonts before release. Elevation (e.g. Copernicus DEM) is not imported yet.

## Roadmap and budgets (targets to measure on device)
| Phase | Scope | iPhone 11 | PC |
|---|---|---|---|
| 1 MVP | driving, map, HUD, intro | 30 fps, <150 draw calls, <300k triangles, <400 MB | 60 fps, <1 GB |
| 2 Story and shops | on-foot, apartment, wardrobe, barber, missions, saves, audio | 30–60 fps, <500 MB | 60 fps, <2 GB |
| 3 Contraband, wanted, garage | police AI, weapons, markets, tuning, traffic | 30 fps with 12 AI cars, <600 MB | 60 fps, 100 AI cars |
| 4 Online | authoritative server, prediction, voice | 8 players, 30 fps | 32 players, 60 fps |

## Repository tree
```
.github/workflows/deploy.yml
.gitignore
apps/online-server/package.json
apps/online-server/src/server.ts
apps/web-client/index.html
apps/web-client/package.json
apps/web-client/smoke.ts
apps/web-client/src/hud.ts
apps/web-client/src/ik.ts
apps/web-client/src/main.ts
apps/web-client/src/render.ts
apps/web-client/src/store.ts
apps/web-client/src/vehicle.ts
docs/GDD.md
package.json
packages/shared-types/index.ts
packages/shared-types/package.json
setup.ps1
setup.sh
tools/osm-algiers/import.mjs
tools/osm-algiers/package.json
tsconfig.json
```
