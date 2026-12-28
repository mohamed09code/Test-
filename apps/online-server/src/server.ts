import { WebSocketServer, WebSocket } from 'ws';
import { MAX_SPEED, type Snapshot } from '@ac/shared';

// Relay stub with basic validation. Cash and inventory must move server-side before real online play.
const wss = new WebSocketServer({ port: 2567, maxPayload: 1024 });
const vec = (a: unknown, n: number) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
const broadcast = (from: WebSocket, msg: Snapshot | object) => {
  for (const c of wss.clients) if (c !== from && c.readyState === WebSocket.OPEN) c.send(JSON.stringify(msg));
};
let next = 0;
wss.on('connection', ws => {
  const id = `p${++next}`;
  let last: { p: number[]; t: number } | undefined;
  ws.on('message', raw => {
    let s: Snapshot;
    try { s = JSON.parse(raw.toString()); } catch { return; }
    if (!vec(s?.p, 3) || !vec(s?.q, 4)) return;
    const t = Date.now();
    if (last && Math.hypot(...s.p.map((v, i) => v - last!.p[i])) > (MAX_SPEED * (t - last.t)) / 1000 + 5) return; // teleport or speed hack
    last = { p: s.p, t };
    broadcast(ws, { id, p: s.p, q: s.q });
  });
  ws.on('close', () => broadcast(ws, { id, gone: true }));
});
console.log('online-server listening on :2567');
