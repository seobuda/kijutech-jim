// Recordatorios y avisos con la app cerrada (Web Push).
// - Los recordatorios van con la cuenta y suenan con un temporizador si la app está abierta.
// - Si el usuario activa los avisos, el móvil se suscribe a Web Push y le pasa sus listas al servidor,
//   que avisa con una notificación aunque la app esté cerrada.
// - Cada aviso lleva un id: venga por el temporizador, por el service worker o como "pendiente" al
//   abrir la app, solo se cuenta una vez.
import { apiFetch } from '../chat/session';
import type { PriceWatch, Vigilado } from './becario';
import { guarda, lee } from './cosas';

function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback) as T;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* sin almacenamiento */
  }
}

/** Id aleatorio de este móvil (para que el servidor sepa a quién avisar). */
export function deviceId(): string {
  let id = load<string>('ente-dispositivo', '');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id)) {
    id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    save('ente-dispositivo', id);
  }
  return id;
}

export interface Recordatorio {
  id: string;
  texto: string;
  /** hora local escrita por Claude (AAAA-MM-DDTHH:MM) */
  cuando: string;
  at: number;
  hecho?: boolean;
  /** cada día a la misma hora. El id acaba en el número de día: el móvil y el servidor llaman igual a cada uno */
  repite?: 'dia';
  /** la herramienta que lo ha puesto */
  de?: string;
}


const FIRED_KEY = 'ente-avisados';

const hhmm = (at: number) => new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
function whenText(at: number) {
  const d = new Date(at);
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = sameDay(d, today) ? 'hoy' : sameDay(d, tomorrow) ? 'mañana' : d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day} ${hhmm(at)}`;
}

export class Avisos {
  list: Recordatorio[] = [];
  /** ids de avisos ya contados (para no repetirlos) */
  private fired = new Set<string>();
  pushActive = false;
  stats = { disparados: 0, sincronizados: 0, pendientes: 0, mensajesSW: 0 };
  /** el aviso automático para Claude */
  onAlert: (msg: string, id: string) => void = () => {};
  private timers = new Map<string, number>();
  private syncTimer = 0;

  constructor(private watch: PriceWatch) {
    navigator.serviceWorker?.addEventListener('message', (e) => {
      const m = e.data as { tipo?: string; id?: string; aviso?: string } | null;
      if (m?.tipo !== 'aviso' || !m.id || !m.aviso) return;
      this.stats.mensajesSW++;
      this.deliver(m.id, m.aviso);
    });
  }

  // --- recordatorios ---
  carga() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers.clear();
    this.fired = new Set(load<string[]>(FIRED_KEY, []));
    this.list = (lee<Recordatorio[]>('recordatorios') ?? []).filter((r) => r && r.id && Number.isFinite(r.at));
  }
  /** Han cambiado desde otro aparato: se vuelven a programar. */
  recarga() {
    this.carga();
    for (const r of this.pending()) this.arm(r);
    this.scheduleSync();
  }
  add(texto: string, cuando: string, minutos = 0, extra: Pick<Recordatorio, 'repite' | 'de'> = {}) {
    // la misma herramienta con el mismo aviso: vale el último
    if (extra.de) this.quitaDe(extra.de, texto);
    // "AAAA-MM-DDTHH:MM" sin zona = hora local del móvil; o "dentro de N minutos" desde ahora
    const at = minutos > 0 ? Date.now() + minutos * 60_000 : new Date(cuando).getTime();
    if (minutos > 0) cuando = new Date(at).toISOString();
    const serie = `rec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const r: Recordatorio = { id: extra.repite ? `${serie}.0` : serie, texto, cuando, at, ...extra };
    this.list.push(r);
    this.list.sort((a, b) => a.at - b.at);
    this.list = this.list.slice(-30);
    this.persist();
    this.arm(r);
    return r;
  }
  removeAt(i: number) {
    const pend = this.pending();
    const r = pend[i];
    if (!r) return;
    window.clearTimeout(this.timers.get(r.id));
    this.list = this.list.filter((x) => x.id !== r.id);
    this.persist();
  }
  /** Los que puso una herramienta: todos, o solo los de ese texto. */
  quitaDe(de: string, texto = '') {
    const fuera = this.list.filter((r) => r.de === de && !r.hecho && (!texto || r.texto === texto));
    if (!fuera.length) return;
    for (const r of fuera) window.clearTimeout(this.timers.get(r.id));
    this.list = this.list.filter((r) => !fuera.includes(r));
    this.persist();
  }
  /** El que se repite, al cumplirse deja puesto el siguiente. */
  private siguiente(r: Recordatorio) {
    if (!r.repite) return;
    const d = new Date(r.at);
    const serie = r.id.slice(0, r.id.lastIndexOf('.'));
    let n = Number(r.id.slice(serie.length + 1));
    do {
      d.setDate(d.getDate() + 1);
      n++;
    } while (d.getTime() <= Date.now());
    const id = `${serie}.${n}`;
    if (this.list.some((x) => x.id === id)) return;
    const otro: Recordatorio = { ...r, id, at: d.getTime(), cuando: d.toISOString(), hecho: false };
    this.list.push(otro);
    this.list.sort((a, b) => a.at - b.at);
    this.arm(otro);
  }
  pending() {
    return this.list.filter((r) => !r.hecho);
  }
  describe() {
    const p = this.pending();
    if (!p.length) return '';
    return `recordatorios: ${p.map((r, i) => `${i + 1}. ${r.texto.slice(0, 40)} (${r.repite ? 'cada día, ' : ''}${whenText(r.at)})`).join(', ')}`;
  }

  /** Programa los temporizadores de lo pendiente (los vencidos con la app cerrada suenan ya). */
  start() {
    for (const r of this.pending()) this.arm(r);
    document.addEventListener('visibilitychange', () => {
      // al volver de segundo plano, por si el sistema congeló los temporizadores
      if (!document.hidden) for (const r of this.pending()) if (r.at <= Date.now()) this.fire(r);
    });
    void this.refreshPush().then(() => this.sync());
  }

  private arm(r: Recordatorio) {
    window.clearTimeout(this.timers.get(r.id));
    const ms = r.at - Date.now();
    if (ms > 2_000_000_000) return; // más de ~23 días: ya se programará otro día
    this.timers.set(r.id, window.setTimeout(() => this.fire(r), Math.max(0, ms)));
  }

  private fire(r: Recordatorio) {
    if (r.hecho) return;
    r.hecho = true;
    this.siguiente(r);
    this.persist();
    this.deliver(r.id, `[Aviso automático] Recordatorio: ${r.texto} (era para las ${hhmm(r.at)}).`);
  }

  private deliver(id: string, aviso: string) {
    if (this.fired.has(id)) return;
    this.fired.add(id);
    save(FIRED_KEY, [...this.fired].slice(-60));
    // un recordatorio que llega por el servidor también queda hecho aquí
    const r = this.list.find((x) => x.id === id);
    if (r && !r.hecho) {
      r.hecho = true;
      this.siguiente(r);
      this.persist();
    }
    this.stats.disparados++;
    this.onAlert(aviso, id);
  }

  private persist() {
    // se quedan los hechos de las últimas 24 h (por si el servidor aún no se ha enterado)
    this.list = this.list.filter((r) => !r.hecho || Date.now() - r.at < 86_400_000);
    guarda('recordatorios', this.list);
    this.scheduleSync();
  }

  // --- sincronización con el servidor ---
  scheduleSync() {
    window.clearTimeout(this.syncTimer);
    this.syncTimer = window.setTimeout(() => void this.sync(), 600);
  }

  async sync() {
    try {
      const res = await apiFetch('/api/avisos/sincronizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: deviceId(),
          recordatorios: this.list.map((r) => ({ id: r.id, texto: r.texto, at: r.at, hecho: !!r.hecho, ...(r.repite && { repite: r.repite }) })),
          vigilados: this.watch.list,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { vigilados: Vigilado[]; pendientes: { id: string; aviso: string }[]; avisos: boolean };
      this.stats.sincronizados++;
      this.watch.merge(data.vigilados ?? []);
      for (const p of data.pendientes ?? []) {
        if (!p?.id || !p.aviso) continue;
        if (!this.fired.has(p.id)) this.stats.pendientes++;
        this.deliver(p.id, p.aviso);
      }
    } catch {
      /* sin red: ya se sincronizará */
    }
  }

  // --- Web Push ---
  get supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  async refreshPush() {
    if (!this.supported || Notification.permission !== 'granted') return (this.pushActive = false);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      this.pushActive = !!(await reg?.pushManager.getSubscription());
    } catch {
      this.pushActive = false;
    }
    return this.pushActive;
  }

  /** Activa los avisos con la app cerrada. Hay que llamarlo desde un toque (iOS lo exige). */
  async enablePush(): Promise<'activo' | 'denegado' | 'no-soportado' | 'error'> {
    if (!this.supported) return 'no-soportado';
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denegado';
    try {
      const reg = (await navigator.serviceWorker.getRegistration('/')) ?? (await navigator.serviceWorker.register('/sw.js', { scope: '/' }));
      await navigator.serviceWorker.ready;
      const { publicKey } = (await (await apiFetch('/api/avisos/clave')).json()) as { publicKey: string };
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) }));
      const r = await apiFetch('/api/avisos/suscribir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: deviceId(), subscription: sub.toJSON() }),
      });
      if (!r.ok) return 'error';
      this.pushActive = true;
      await this.sync();
      return 'activo';
    } catch (err) {
      console.warn('No se pudieron activar los avisos', err);
      return 'error';
    }
  }

  /** Al salir de la cuenta: a este móvil ya no le llega nada suyo. */
  async olvidaMovil() {
    window.clearTimeout(this.syncTimer);
    await apiFetch('/api/avisos/olvidar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: deviceId() }) }).catch(() => undefined);
  }

  async disablePush() {
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      await (await reg?.pushManager.getSubscription())?.unsubscribe();
    } catch {
      /* da igual */
    }
    await apiFetch('/api/avisos/suscribir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: deviceId(), subscription: null }) }).catch(() => undefined);
    this.pushActive = false;
  }
}

function b64ToBytes(b64url: string) {
  const b64 = (b64url + '='.repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
