// Efecto de humo (partículas) de ~1 s. A mitad de la animación, cuando el humo tapa a Mark,
// se ejecuta `onCovered` para cambiar la escena sin que se vea el salto.
import { el } from '../character/svg';

export function smoke(layer: SVGGElement, onCovered: () => void, duration = 1000): Promise<void> {
  const g = el('g', { class: 'smoke' }, layer);
  // velo suave que tapa el escenario entero en el punto medio
  const veil = el('rect', { x: -800, y: -800, width: 2000, height: 1600, fill: '#f4f6fb', opacity: 0 }, g);
  type P = { node: SVGCircleElement; x: number; y: number; r: number; vx: number; vy: number; delay: number };
  const parts: P[] = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const x = 90 + Math.random() * 220;
    const y = 90 + Math.random() * 520;
    const shade = 225 + Math.floor(Math.random() * 25);
    parts.push({
      node: el('circle', { cx: x, cy: y, r: 0, fill: `rgb(${shade},${shade},${shade + 4})`, opacity: 0 }, g),
      x,
      y,
      r: 38 + Math.random() * 42,
      vx: (x - 200) * 0.25,
      vy: -30 - Math.random() * 40,
      delay: Math.random() * 0.15,
    });
  }
  return new Promise((resolve) => {
    const start = performance.now();
    let swapped = false;
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      for (const p of parts) {
        const k = Math.max(0, Math.min(1, (t - p.delay) / (1 - p.delay)));
        const grow = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
        const alpha = k < 0.5 ? Math.min(1, k / 0.3) : Math.max(0, 1 - (k - 0.55) / 0.45);
        p.node.setAttribute('cx', String(p.x + p.vx * k));
        p.node.setAttribute('cy', String(p.y + p.vy * k));
        p.node.setAttribute('r', String(p.r * (0.3 + 0.7 * grow)));
        p.node.setAttribute('opacity', String(alpha * 0.95));
      }
      veil.setAttribute('opacity', String(Math.max(0, 1 - Math.abs(t - 0.5) / 0.22) * 0.9));
      if (!swapped && t >= 0.5) {
        swapped = true;
        onCovered();
      }
      if (t < 1) requestAnimationFrame(frame);
      else {
        g.remove();
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}
