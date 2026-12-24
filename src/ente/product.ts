// Lo que hace falta para que alguien nuevo lo use sin explicaciones: bienvenida con ideas tocables,
// ajustes (voz, sonidos, uso de hoy, borrar conversación, privacidad, salir) y aviso sin conexión.
import { apiFetch } from '../chat/session';
import type { Cuaderno } from './cuaderno';
import { botonSeguro } from './recuerdos';

const WELCOME_KEY = 'ente-bienvenida';

/** Ideas que enseñan lo que sabe hacer (una por función). */
export const IDEAS: { texto: string }[] = [
  { texto: 'Vamos a pensar' },
  { texto: 'Prepárame un fin de semana en Oporto con tus ayudantes' },
  { texto: 'Represéntame cómo una vacuna enseña al cuerpo' },
  { texto: 'Ayúdame a concentrarme 25 minutos' },
  { texto: 'Búscame unos auriculares por menos de 100 euros' },
  { texto: 'Transfórmate en un dragón' },
];

function readFlag(key: string) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function writeFlag(key: string, on: boolean) {
  try {
    if (on) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    /* sin almacenamiento */
  }
}

export interface ProductDeps {
  /** Envía una frase como si la hubiera dicho el usuario. */
  send: (texto: string) => void;
  /** Voz y sonidos (lo que ya controla el botón 🔊 y los efectos). */
  voz: { get: () => boolean; set: (on: boolean) => void };
  sonidos: { get: () => boolean; set: (on: boolean) => void };
  /** Borra la conversación y lo que hay en pantalla. */
  borrar: () => Promise<void>;
  say: (texto: string) => void;
  /** Lo que recuerda de la persona. */
  memoria: { ver: () => Promise<void>; get: () => boolean; set: (on: boolean) => Promise<void>; olvidar: () => Promise<boolean> };
  cuenta: () => void;
  salir: () => Promise<void>;
  /** Permiso para apuntar lo que se habla y mejorarlo. */
  cuaderno: Cuaderno;
  /** Avisos con la app cerrada (recordatorios y precios, por Web Push). */
  avisos?: { supported: () => boolean; get: () => boolean; set: (on: boolean) => Promise<string> };
}

export class Product {
  readonly stats = { bienvenidas: 0, ideas: 0, ajustes: 0 };
  private sheet: HTMLElement;
  private welcome: HTMLElement;
  private offline: HTMLElement;
  private permiso: HTMLElement;

  constructor(
    private root: HTMLElement,
    private d: ProductDeps,
  ) {
    this.welcome = this.make('div', 'ente-bienvenida');
    this.welcome.hidden = true;
    this.welcome.setAttribute('role', 'dialog');
    this.welcome.setAttribute('aria-label', 'Bienvenida');
    this.sheet = this.make('div', 'ente-ajustes');
    this.sheet.hidden = true;
    this.sheet.setAttribute('role', 'dialog');
    this.sheet.setAttribute('aria-label', 'Ajustes');
    this.permiso = this.make('div', 'ente-permiso');
    this.permiso.hidden = true;
    this.permiso.setAttribute('role', 'dialog');
    this.permiso.setAttribute('aria-label', 'Ayudar a mejorarme');
    this.offline = this.make('div', 'ente-offline');
    this.offline.hidden = navigator.onLine !== false;
    this.offline.setAttribute('role', 'status');
    this.offline.textContent = 'Sin conexión: lo que digas no me llegará';
    // las hojas, sobre toda la app (y por debajo de la pantalla del PIN); el aviso, dentro del escenario
    document.body.append(this.welcome, this.sheet, this.permiso);
    root.append(this.offline);
    window.addEventListener('online', () => (this.offline.hidden = true));
    window.addEventListener('offline', () => (this.offline.hidden = false));

    document.getElementById('ajustes')!.addEventListener('click', () => void this.openSettings());
  }

  private make(tag: string, cls: string) {
    const el = document.createElement(tag);
    el.className = cls;
    return el;
  }

  get firstTime() {
    return !readFlag(WELCOME_KEY);
  }

  /** Una vez por persona: ¿se puede usar lo que hablemos para mejorarlo? Las dos respuestas pesan lo mismo. */
  askNotebook(luego: () => void) {
    const h = this.make('h2', '');
    h.textContent = '¿Me ayudas a mejorar?';
    const p = this.make('p', '');
    p.textContent = 'Lo que recuerdo de ti es solo para ti. Aparte, quien me ha creado podría leer una copia de lo que hablemos, con ayuda de una inteligencia artificial, para mejorarme. Se borra a los 90 días. Nunca guardo tu voz ni tus fotos.';
    const p2 = this.make('p', 'consejo');
    p2.textContent = 'Si dices que no, funciono igual. Puedes cambiarlo o borrarlo en Ajustes.';
    const fila = this.make('div', 'opciones');
    for (const [texto, si] of [['No, gracias', false], ['Sí, te ayudo', true]] as const) {
      const b = this.make('button', '') as HTMLButtonElement;
      b.type = 'button';
      b.textContent = texto;
      b.addEventListener('click', async () => {
        this.permiso.hidden = true;
        if (!(await this.d.cuaderno.elige(si)) && si) this.d.say('No he podido activarlo. Prueba en Ajustes.');
        luego();
      });
      fila.append(b);
    }
    this.permiso.replaceChildren(h, p, p2, fila);
    this.permiso.hidden = false;
  }

  /** Tarjeta de bienvenida: qué es, qué no es y por dónde empezar. */
  showWelcome(force = false) {
    if (!force && !this.firstTime) return false;
    this.stats.bienvenidas++;
    this.welcome.replaceChildren();
    const h = this.make('h2', '');
    h.textContent = force ? 'Ideas' : 'Hola. Soy un ente.';
    const p = this.make('p', '');
    p.textContent = force
      ? 'Toca una o dímelo con tus palabras.'
      : 'Háblame o escríbeme. Pienso contigo, busco cosas y, si el trabajo es grande, saco ayudantes que lo hacen por partes. Recuerdo lo que hablamos: en Ajustes lo ves y lo borras. Soy una inteligencia artificial: puedo equivocarme.';
    const ul = this.make('div', 'ideas');
    for (const idea of IDEAS) {
      const b = this.make('button', 'idea') as HTMLButtonElement;
      b.type = 'button';
      b.textContent = idea.texto;
      b.addEventListener('click', () => {
        this.stats.ideas++;
        this.closeWelcome();
        this.d.send(idea.texto);
      });
      ul.append(b);
    }
    const tip = this.make('p', 'consejo');
    tip.textContent = 'El micrófono está cerrado hasta que lo tocas. En «Escribir» tienes el teclado, la cámara y los ajustes.';
    const close = this.make('button', 'cerrar') as HTMLButtonElement;
    close.type = 'button';
    close.textContent = 'Empezar';
    close.addEventListener('click', () => this.closeWelcome());
    this.welcome.append(h, p, ul, tip, close);
    this.welcome.hidden = false;
    return true;
  }

  closeWelcome() {
    this.welcome.hidden = true;
    writeFlag(WELCOME_KEY, true);
  }

  async openSettings() {
    this.stats.ajustes++;
    const s = this.sheet;
    s.replaceChildren();
    const h = this.make('h2', '');
    h.textContent = 'Ajustes';

    const toggle = (label: string, get: () => boolean, set: (on: boolean) => void) => {
      const row = this.make('label', 'fila');
      const span = this.make('span', '');
      span.textContent = label;
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.checked = get();
      input.addEventListener('change', () => set(input.checked));
      row.append(span, input);
      return row;
    };

    const uso = this.make('div', 'uso');
    uso.textContent = 'Uso de hoy: …';
    void this.loadUsage(uso);

    const action = (label: string, fn: () => void, cls = '') => {
      const b = this.make('button', `accion ${cls}`) as HTMLButtonElement;
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', fn);
      return b;
    };

    const priv = document.createElement('a');
    priv.className = 'accion';
    priv.href = '/privacidad';
    priv.target = '_blank';
    priv.rel = 'noopener';
    priv.textContent = 'Privacidad y datos';

    // avisos con la app cerrada: el interruptor pide el permiso (en iPhone, solo con la app instalada)
    const avisosRow: HTMLElement[] = [];
    const av = this.d.avisos;
    if (av?.supported()) {
      const row = toggle('Avisos con la app cerrada', av.get, () => undefined);
      const input = row.querySelector('input')!;
      const note = this.make('div', 'uso-avisos');
      input.addEventListener('change', async () => {
        input.disabled = true;
        const r = await av.set(input.checked);
        input.checked = av.get();
        input.disabled = false;
        note.textContent = r === 'activo' ? 'Activados: recordatorios y precios te llegarán aunque cierres la app.' : r === 'denegado' ? 'El móvil no ha dado permiso. Puedes darlo en los ajustes del navegador.' : r === 'error' ? 'No se han podido activar.' : '';
      });
      avisosRow.push(row, note);
    } else if (av) {
      const note = this.make('div', 'uso-avisos');
      note.textContent = 'Avisos con la app cerrada: en iPhone, añade la app a la pantalla de inicio y ábrela desde ahí.';
      avisosRow.push(note);
    }

    // guardar lo que se habla: interruptor y, aparte, borrar lo ya guardado
    const cuad = this.d.cuaderno;
    const cuadNota = this.make('div', 'uso-avisos');
    cuadNota.setAttribute('role', 'status');
    const cuadFila = toggle('Ayudar a mejorarme', () => cuad.permiso, () => undefined);
    const cuadInput = cuadFila.querySelector('input')!;
    cuadInput.addEventListener('change', async () => {
      cuadInput.disabled = true;
      const ok = await cuad.elige(cuadInput.checked);
      cuadInput.checked = cuad.permiso;
      cuadInput.disabled = false;
      cuadNota.textContent = !ok ? 'No se ha podido cambiar.' : cuad.permiso ? 'Quien me ha creado podrá leer lo que hablemos. Se borra a los 90 días.' : 'Ya no apunto nada nuevo. Lo anterior sigue hasta que lo borres.';
    });

    const mem = this.d.memoria;
    const memNota = this.make('div', 'uso-avisos');
    memNota.setAttribute('role', 'status');

    s.append(
      h,
      action('Lo que recuerdo de ti', () => {
        this.closeSettings();
        void mem.ver();
      }),
      toggle('Recordar lo que hablamos', mem.get, async (on) => {
        await mem.set(on);
        memNota.textContent = mem.get() !== on ? 'No se ha podido cambiar.' : on ? 'Encendida.' : 'Ya no aprendo ni uso nada. Lo que sabía sigue guardado hasta que lo borres.';
      }),
      memNota,
      toggle('Voz', this.d.voz.get, this.d.voz.set),
      toggle('Sonidos', this.d.sonidos.get, this.d.sonidos.set),
      ...avisosRow,
      cuadFila,
      cuadNota,
      uso,
      action('Ideas para empezar', () => {
        this.closeSettings();
        this.showWelcome(true);
      }),
      action('Borrar la conversación', async () => {
        await this.d.borrar();
        this.closeSettings();
        this.d.say('He olvidado esta conversación. Empezamos de cero.');
      }),
      action('Borrar lo apuntado para mejorarme', async () => {
        cuadNota.textContent = (await cuad.borra()) ? 'Borrado.' : 'No se ha podido borrar. Prueba otra vez.';
      }),
      botonSeguro('Olvidar todo lo que sé de ti', '¿Seguro? No se puede deshacer', async () => {
        memNota.textContent = (await mem.olvidar()) ? 'Olvidado todo.' : 'No se ha podido borrar. Prueba otra vez.';
        memNota.scrollIntoView({ block: 'nearest' });
      }, 'accion'),
      priv,
      action('Tu cuenta', () => {
        this.closeSettings();
        this.d.cuenta();
      }),
      action('Cerrar sesión', () => void this.d.salir(), 'tenue'),
      action('Cerrar', () => this.closeSettings(), 'cerrar'),
    );
    s.hidden = false;
  }

  closeSettings() {
    this.sheet.hidden = true;
  }

  private async loadUsage(el: HTMLElement) {
    try {
      const r = await apiFetch('/api/uso');
      if (!r.ok) throw new Error();
      const u = (await r.json()) as { restante: number; mensajes: number; limite: number };
      const pct = Math.round((1 - u.restante) * 100);
      el.replaceChildren();
      const t = this.make('div', '');
      t.textContent = u.limite > 0 ? `Uso de hoy: ${pct}% · ${u.mensajes} mensajes` : `Uso de hoy: ${u.mensajes} mensajes`;
      const bar = this.make('div', 'barra');
      const fill = this.make('i', '');
      fill.style.width = `${Math.min(100, pct)}%`;
      bar.append(fill);
      el.append(t, bar);
    } catch {
      el.textContent = 'Uso de hoy: no disponible';
    }
  }
}
