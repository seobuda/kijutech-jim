// Los otros cuerpos que el ente saca de sí mismo: ayudantes (con ojos, que trabajan y se hablan),
// actores de una representación (con figura) y temas de un mapa (sin ojos). Se desprenden de él,
// los une un hilo de glifos y, cuando uno le dice algo a otro, el mensaje viaja por ese hilo.
import { figura } from './formas3d';
import { PUNTOS_SAT, type Cuerpo, type SateliteGL } from './cuerpo';
import { rejillaEmoji } from './shapes';

export type EstadoSat = 'quieto' | 'trabaja' | 'habla' | 'escucha' | 'hecho' | 'fallo';

export interface Satelite {
  id: string;
  /** destino (px) y radio */
  x: number;
  y: number;
  r: number;
  /** 'esfera' o un emoji */
  forma: string;
  /** 0 = del color del ente, 1 = coral */
  tinte: number;
  ojos: boolean;
  estado: EstadoSat;
  /** a quién mira ('ente', otro id o nadie) */
  mira: string | null;
  // estado interno
  px: number;
  py: number;
  pr: number;
  pt: number;
  wave: number;
  look: { x: number; y: number };
  fase: number;
  parpadeo: number;
  salto: number;
}

interface Hilo {
  de: string;
  a: string;
  t0: number;
  dur: number;
}

type Glifo = (x: number, y: number, size: number, alpha: number, g: number) => void;
const FUERA = 12;

export class Satelites {
  lista: Satelite[] = [];
  /** uniones que se quedan dibujadas */
  enlaces: { de: string; a: string }[] = [];
  /** mensajes que han viajado (para las pruebas) */
  viajes = 0;
  private hilos: Hilo[] = [];
  private volviendo = false;
  private t = 0;

  constructor(
    private centro: () => { x: number; y: number; r: number },
    private cuerpo: Cuerpo | null,
  ) {}

  get activos() {
    return this.lista.length > 0 && !this.volviendo;
  }

  /** Saca un cuerpo de dentro del ente hacia su sitio. */
  saca(d: { id: string; x: number; y: number; r: number; forma?: string; tinte?: number; ojos?: boolean }) {
    if (this.volviendo) {
      this.lista = [];
      this.volviendo = false;
    }
    const c = this.centro();
    let forma = 'esfera';
    if (d.forma && d.forma !== 'esfera') {
      const m = rejillaEmoji(d.forma);
      if (m) {
        forma = d.forma;
        this.cuerpo?.figura(forma, () => figura(m, PUNTOS_SAT));
      }
    }
    const previo = this.busca(d.id);
    const s: Satelite = {
      id: d.id,
      x: d.x,
      y: d.y,
      r: d.r,
      forma,
      tinte: d.tinte ?? 0,
      ojos: d.ojos ?? true,
      estado: 'quieto',
      mira: null,
      px: previo?.px ?? c.x,
      py: previo?.py ?? c.y,
      pr: previo?.pr ?? 4,
      pt: previo?.pt ?? 0,
      wave: 0,
      look: { x: 0, y: 0 },
      fase: Math.random() * 10,
      parpadeo: this.t + 1 + Math.random() * 3,
      salto: 0,
    };
    if (previo) this.lista[this.lista.indexOf(previo)] = s;
    else this.lista.push(s);
    return s;
  }

  busca(id: string) {
    return this.lista.find((s) => s.id === id);
  }

  quita(ids: string[]) {
    this.lista = this.lista.filter((s) => !ids.includes(s.id));
  }

  /** Un mensaje sale de un cuerpo y llega a otro ('ente' = el principal). */
  hilo(de: string, a: string, seg = 1.1) {
    this.hilos.push({ de, a, t0: this.t, dur: seg });
    this.viajes++;
  }

  /** Vuelven todos dentro del ente. */
  recoge(yaMismo = false) {
    this.enlaces = [];
    this.hilos = [];
    if (yaMismo) this.lista = [];
    this.volviendo = this.lista.length > 0;
  }

  private punto(id: string) {
    if (id === 'ente') return this.centro();
    const s = this.busca(id);
    return s ? { x: s.px, y: s.py, r: s.pr } : null;
  }

  paso(dt: number, t: number, calma: boolean) {
    this.t = t;
    if (!this.lista.length) return;
    const c = this.centro();
    const k = 1 - Math.exp(-dt * (calma ? 30 : 5));
    for (const s of this.lista) {
      const [x, y, r] = this.volviendo ? [c.x, c.y, 2] : [s.x, s.y, s.r];
      s.px += (x - s.px) * k;
      s.py += (y - s.py) * k;
      s.pr += (r - s.pr) * k;
      s.pt += ((s.estado === 'fallo' ? 1 : s.tinte) - s.pt) * k;
      s.wave += ((s.estado === 'habla' ? 0.75 + 0.35 * Math.sin(t * 5.3 + s.fase) * Math.sin(t * 2.1) : s.estado === 'trabaja' ? 0.18 : 0) - s.wave) * (1 - Math.exp(-dt * 8));
      s.salto *= Math.exp(-dt * 5);
      // mira a quien le habla o a quien habla; si trabaja, a lo suyo
      let lx = Math.sin(t * 0.6 + s.fase) * 0.25;
      let ly = 0.05;
      const o = s.mira ? this.punto(s.mira) : null;
      if (o) {
        const d = Math.hypot(o.x - s.px, o.y - s.py) || 1;
        [lx, ly] = [(o.x - s.px) / d, (o.y - s.py) / d];
      } else if (s.estado === 'trabaja') [lx, ly] = [Math.sin(t * 2.2 + s.fase) * 0.7, 0.45];
      s.look.x += (lx - s.look.x) * (1 - Math.exp(-dt * 12));
      s.look.y += (ly - s.look.y) * (1 - Math.exp(-dt * 12));
    }
    if (this.volviendo && this.lista.every((s) => s.pr < 4)) {
      this.lista = [];
      this.volviendo = false;
    }
    this.hilos = this.hilos.filter((h) => t - h.t0 < h.dur + 0.3);
  }

  gl(tilt: { x: number; y: number }): SateliteGL[] {
    return this.lista.map((s) => ({
      forma: s.forma,
      x: s.px,
      y: s.py - s.salto * 14,
      r: s.pr * (1 + s.wave * 0.03),
      tinte: s.pt,
      luz: s.estado === 'fallo' ? 0.45 : s.estado === 'quieto' && s.ojos ? 0.85 : 1.1,
      wave: s.wave,
      yaw: s.look.x * 0.45 + tilt.x * 0.5,
      pitch: s.look.y * 0.3 + tilt.y * 0.3,
    }));
  }

  /** Capa 2D: hilos, mensajes que viajan, glifos de trabajo y ojos. */
  dibuja(ctx: CanvasRenderingContext2D, glifo: Glifo, ojo: string, sin3d: boolean) {
    const t = this.t;
    if (!this.lista.length && !this.hilos.length) return;
    const curva = (de: string, a: string) => {
      const p = this.punto(de);
      const q = this.punto(a);
      if (!p || !q) return null;
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
      const [ax, ay] = [p.x + ux * p.r * 0.9, p.y + uy * p.r * 0.9];
      const [bx, by] = [q.x - ux * q.r * 0.95, q.y - uy * q.r * 0.95];
      // entre dos que están a la misma altura, el arco pasa por encima de los que haya en medio
      const alto = Math.abs(uy) < 0.35 ? -Math.min(90, 26 + d * 0.22) : 0;
      const [mx, my] = [(ax + bx) / 2 + -uy * 14, (ay + by) / 2 + ux * 6 + alto];
      return {
        d,
        en: (u: number): [number, number] => [(1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u * u * by],
      };
    };
    if (!this.volviendo)
      for (const e of this.enlaces) {
        const c = curva(e.de, e.a);
        if (!c) continue;
        const n = Math.max(4, Math.round(c.d / 15));
        for (let i = 0; i < n; i++) {
          const u = (i / n + t * 0.03) % 1;
          const [x, y] = c.en(u);
          glifo(x, y, 10, 0.34 * Math.sin(u * Math.PI) + 0.06, i);
        }
      }
    for (const h of this.hilos) {
      const c = curva(h.de, h.a);
      if (!c) continue;
      const avance = ((t - h.t0) / h.dur) * 1.5;
      for (let i = 0; i < 30; i++) {
        const u = avance - (i / 30) * 0.5;
        if (u <= 0 || u >= 1) continue;
        const [x, y] = c.en(u);
        const j = Math.sin(i * 7.3) * 5 * (i / 30 + 0.2);
        glifo(x + j, y + Math.cos(i * 5.1) * 5 * (i / 30 + 0.2), 17 - i * 0.28, 1 - i / 34, i + Math.floor(t * 10));
      }
    }
    for (const s of this.lista) {
      if (sin3d)
        for (let i = 0; i < 80; i++) {
          const a = i * 2.4;
          const r = Math.sqrt(i / 80) * s.pr;
          glifo(s.px + Math.cos(a) * r, s.py + Math.sin(a) * r, 9, 0.35 + (0.6 * i) / 80, i);
        }
      if (s.estado === 'trabaja' && !this.volviendo)
        for (let i = 0; i < 9; i++) {
          const a = t * 2.4 + s.fase + (i / 9) * Math.PI * 1.3;
          glifo(s.px + Math.cos(a) * (s.pr + FUERA), s.py + Math.sin(a) * (s.pr + FUERA) * 0.42, 11, 0.25 + (i / 9) * 0.75, i + Math.floor(t * 6));
        }
      if (s.ojos && s.pr > 10) this.ojos(ctx, s, ojo);
    }
    ctx.globalAlpha = 1;
  }

  private ojos(ctx: CanvasRenderingContext2D, s: Satelite, color: string) {
    const t = this.t;
    if (t > s.parpadeo + 0.14) s.parpadeo = t + 2 + Math.random() * 4;
    const abre = t > s.parpadeo ? 0.1 : s.estado === 'fallo' ? 0.35 : s.estado === 'trabaja' ? 0.75 : 1;
    const k = s.pr / 36;
    const x = s.px + s.look.x * 7 * k;
    const y = s.py - s.salto * 14 - 3 * k + s.look.y * 6 * k;
    for (const lado of [-1, 1]) {
      const ex = x + lado * 8.5 * k;
      const g = ctx.createRadialGradient(ex, y, 0, ex, y, 11 * k);
      g.addColorStop(0, 'rgba(0,0,0,.95)');
      g.addColorStop(0.6, 'rgba(0,0,0,.8)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(ex - 11 * k, y - 11 * k, 22 * k, 22 * k);
      ctx.fillStyle = color;
      const [w, h] = [6.4 * k, Math.max(1.6, 10.5 * k * abre)];
      ctx.beginPath();
      ctx.roundRect(ex - w / 2, y - h / 2, w, h, Math.min(w, h) / 2);
      ctx.fill();
      // hecho: ojos contentos
      if (s.estado === 'hecho' && abre > 0.5) {
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(ex, y + h * 0.5, w * 0.62, h * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
