// Temporizador de foco: el ente se vuelve un reloj vivo que se va consumiendo.
// Sigue contando aunque el ente cambie de forma (entonces se ve en pequeño arriba).
import { getAudioContext } from '../audio';

export interface TimerInfo {
  minutos: number;
  etiqueta: string;
  /** plan "si me atasco…" (ritual de foco) */
  plan?: string;
  /** cuándo empezó (ms) */
  inicio?: number;
}

export class FocusTimer {
  private endAt = 0;
  private total = 0;
  private interval = 0;
  info: TimerInfo | null = null;
  /** se llama cada ~250 ms con la fracción que queda (1 → 0) */
  onTick: (frac: number) => void = () => {};
  onEnd: (info: TimerInfo) => void = () => {};
  /** al arrancar o parar (para mantener la pantalla encendida) */
  onRunning: (running: boolean) => void = () => {};

  constructor(private el: HTMLElement) {}

  get running() {
    return this.info !== null;
  }

  get remainingMs() {
    return this.running ? Math.max(0, this.endAt - Date.now()) : 0;
  }

  start(minutos: number, etiqueta = '', plan = '') {
    this.cancel();
    this.total = minutos * 60_000;
    this.endAt = Date.now() + this.total;
    this.info = { minutos, etiqueta, plan: plan || undefined, inicio: Date.now() };
    this.el.hidden = false;
    this.el.innerHTML = '<div class="t"></div><div class="e"></div><div class="p"></div>';
    (this.el.querySelector('.e') as HTMLElement).textContent = etiqueta;
    (this.el.querySelector('.p') as HTMLElement).textContent = plan ? `si me atasco: ${plan}` : '';
    this.onRunning(true);
    this.tick();
    this.interval = window.setInterval(() => this.tick(), 250);
  }

  cancel() {
    clearInterval(this.interval);
    const was = this.info !== null;
    this.info = null;
    this.el.hidden = true;
    if (was) this.onRunning(false);
  }

  /** Minutos que lleva en marcha (para avisar al cancelar). */
  get elapsedMin() {
    return this.info?.inicio ? Math.round((Date.now() - this.info.inicio) / 60000) : 0;
  }

  /** Grande, dentro del anillo (y en px de pantalla), o pequeño arriba. */
  place(big: boolean, y?: number) {
    this.el.classList.toggle('mini', !big);
    if (big && y !== undefined) this.el.style.top = `${y}px`;
  }

  private tick() {
    if (!this.info) return;
    const left = this.remainingMs;
    const s = Math.ceil(left / 1000);
    const txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const t = this.el.querySelector('.t');
    if (t && t.textContent !== txt) t.textContent = txt;
    this.onTick(this.total ? left / this.total : 0);
    if (left <= 0) {
      const info = this.info;
      this.cancel();
      chime();
      this.onEnd(info);
    }
  }
}

/** Tres notas suaves al terminar. */
function chime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    [660, 880, 990].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, now + i * 0.18);
      g.gain.linearRampToValueAtTime(0.18, now + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(now + i * 0.18);
      o.stop(now + i * 0.18 + 0.65);
    });
  } catch {
    /* sin audio */
  }
}
