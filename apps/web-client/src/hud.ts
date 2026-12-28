import type { Block, Input } from '@ac/shared';

export function bindHud(input: Input, onTap: (key: string) => void) {
  const stick = document.getElementById('stick')!, knob = stick.firstElementChild as HTMLElement;
  const move = (e: PointerEvent) => {
    if (!stick.hasPointerCapture(e.pointerId)) return;
    const r = stick.getBoundingClientRect();
    input.steer = Math.max(-1, Math.min(1, (e.clientX - r.x - r.width / 2) / (r.width / 2)));
    knob.style.transform = `translateX(${input.steer * 46}px)`;
  };
  stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); move(e); };
  stick.onpointermove = move;
  stick.onpointerup = stick.onpointercancel = () => { input.steer = 0; knob.style.transform = ''; };
  document.querySelectorAll<HTMLElement>('[data-k]').forEach(b => {
    const k = b.dataset.k!;
    const set = (on: boolean) => {
      if (k === 'gas' || k === 'brake') input[k] = +on;
      else if (k === 'drift' || k === 'nitro') input[k] = on;
      else if (on) onTap(k);
    };
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); set(true); };
    b.onpointerup = b.onpointercancel = () => set(false);
  });
}

export function drawRadar(c: CanvasRenderingContext2D, pos: { x: number; z: number }, yaw: number, blocks: Block[]) {
  c.clearRect(0, 0, 240, 240);
  c.save();
  c.beginPath(); c.arc(120, 120, 120, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#0b2a3fcc'; c.fillRect(0, 0, 240, 240);
  c.translate(120, 120); c.rotate(yaw + Math.PI); // heading is always up
  c.fillStyle = '#c9d3d6';
  for (const b of blocks) {
    const x = (b.x - pos.x) * 1.5, z = (b.z - pos.z) * 1.5;
    if (Math.abs(x) < 180 && Math.abs(z) < 180) c.fillRect(x - b.w * 0.75, z - b.d * 0.75, b.w * 1.5, b.d * 1.5);
  }
  c.restore();
  c.fillStyle = '#d21034'; c.beginPath(); c.moveTo(120, 106); c.lineTo(130, 132); c.lineTo(110, 132); c.fill();
}
