// OpenStreetMap -> sanitised, chunked collision boxes. Data (c) OpenStreetMap contributors, ODbL.
import { mkdir, writeFile } from 'node:fs/promises';
const BBOX = '36.766,3.048,36.790,3.068'; // S,W,N,E: Casbah and Alger-Centre
const ORIGIN = { lat: 36.7775, lon: 3.059 }, CHUNK = 250, M = 111320, K = Math.cos((ORIGIN.lat * Math.PI) / 180);
const project = g => [(ORIGIN.lon - g.lon) * M * K, (g.lat - ORIGIN.lat) * M]; // +z north, +x west

function orientedBox(pts) { // aligned on the longest wall
  let best = 0, yaw = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
    if (Math.hypot(dx, dz) > best) { best = Math.hypot(dx, dz); yaw = Math.atan2(dx, dz); }
  }
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const u = pts.map(([x, z]) => x * s + z * c), v = pts.map(([x, z]) => x * c - z * s);
  const cu = (Math.min(...u) + Math.max(...u)) / 2, cv = (Math.min(...v) + Math.max(...v)) / 2;
  return { x: cu * s + cv * c, z: cu * c - cv * s, w: Math.max(...v) - Math.min(...v), d: Math.max(...u) - Math.min(...u), yaw };
}

const res = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: { 'User-Agent': 'algiers-chronicles-importer/0.1' },
  body: new URLSearchParams({ data: `[out:json][timeout:120];(way[building](${BBOX});way[highway~"^(primary|secondary|tertiary|residential)$"](${BBOX}););out geom;` }),
});
if (!res.ok) throw new Error(`Overpass returned ${res.status}; wait a minute and retry`);

const chunks = {}, palms = [];
let spawn = [0, 0, 0], nearest = Infinity;
for (const { tags = {}, geometry = [] } of (await res.json()).elements) {
  const pts = geometry.filter(Boolean).map(project);
  if (tags.building && pts.length >= 4) {
    const box = orientedBox(pts);
    if (box.w < 1 || box.d < 1) continue;
    const h = Math.min(80, Math.max(3, parseFloat(tags.height) || tags['building:levels'] * 3.2 || 9));
    (chunks[`${Math.floor(box.x / CHUNK)}_${Math.floor(box.z / CHUNK)}`] ??= []).push({ ...box, h });
  } else if (tags.highway) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az) || 1;
      if (/primary|secondary/.test(tags.highway)) palms.push([mx - ((bz - az) / len) * 6, mz + ((bx - ax) / len) * 6]);
      if (Math.hypot(mx, mz) < nearest) { nearest = Math.hypot(mx, mz); spawn = [mx, mz, Math.atan2(bx - ax, bz - az)]; }
    }
  }
}
const out = new URL('../../apps/web-client/public/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('city.json', out), JSON.stringify({ attribution: '© OpenStreetMap contributors', spawn, palms, chunks }));
console.log(`${Object.values(chunks).flat().length} buildings in ${Object.keys(chunks).length} chunks`);
