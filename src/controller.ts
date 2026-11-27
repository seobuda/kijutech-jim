// API única para mover a Mark. La usan el panel /debug y las herramientas de Claude.
import type { Animator } from './character/animator';
import { EXPRESIONES, type Expresion } from './character/expressions';
import { GESTOS, type Gesto } from './character/gestures';
import { ESCENAS, SCENE_POSES, renderScene, type Escena } from './scene/scenes';
import { smoke } from './scene/smoke';
import { Cartel, MAX_OBJETOS, ObjectsLayer, TIPOS_OBJETO, type TipoObjeto } from './scene/objects';
import type { Stage } from './stage';

export type MarkState = 'escuchando' | 'pensando' | 'hablando' | 'trabajando';
export const ESTADOS: MarkState[] = ['escuchando', 'pensando', 'hablando', 'trabajando'];

const STATE_LABEL: Record<MarkState, string> = {
  escuchando: '👂 Escuchando',
  pensando: '💭 Pensando…',
  hablando: '💬 Hablando',
  trabajando: '💻 Trabajando',
};

export interface Accion {
  nombre: string;
  args: unknown[];
  t: number;
}

function check<T extends string>(value: string, valid: readonly T[], what: string): T {
  const v = String(value ?? '').trim().toLowerCase() as T;
  if (!valid.includes(v)) throw new Error(`${what} desconocido: "${value}". Válidos: ${valid.join(', ')}`);
  return v;
}

export class MarkController {
  state: MarkState = 'escuchando';
  scene: Escena = 'principal';
  readonly acciones: Accion[] = [];
  readonly objects: ObjectsLayer;
  readonly cartel: Cartel;
  private winkTimer = 0;
  private stateEl: HTMLElement | null;
  private sceneBusy: Promise<void> = Promise.resolve();
  showStateLabel = false;

  constructor(
    private stage: Stage,
    readonly animator: Animator,
  ) {
    this.objects = new ObjectsLayer(stage.objects);
    this.cartel = new Cartel(stage.cartel);
    this.stateEl = document.getElementById('estado');
    renderScene(stage, 'principal');
  }

  private log(nombre: string, ...args: unknown[]) {
    this.acciones.push({ nombre, args, t: Date.now() });
  }

  get expression(): Expresion {
    return this.animator.expression;
  }

  setState(s: MarkState) {
    this.state = check(s, ESTADOS, 'Estado');
    this.log('estado', s);
    if (this.stateEl) this.stateEl.textContent = this.showStateLabel ? STATE_LABEL[this.state] : '';
    document.body.dataset.estado = this.state;
  }

  setExpresion(nombre: string): string {
    const e = check(nombre, EXPRESIONES, 'Expresión');
    this.log('set_expresion', e);
    clearTimeout(this.winkTimer);
    const prev = this.animator.expression === 'guiño' ? 'neutral' : this.animator.expression;
    this.animator.setExpression(e);
    if (e === 'guiño') {
      // el guiño es momentáneo: vuelve a la expresión anterior
      this.winkTimer = window.setTimeout(() => this.animator.setExpression(prev), 1300);
    }
    return `Expresión: ${e}`;
  }

  /** Lanza un gesto y espera a que termine (los gestos en bucle resuelven al instante). */
  async gesto(nombre: string): Promise<string> {
    const g = check(nombre, GESTOS, 'Gesto') as Gesto;
    this.log('gesto', g);
    const done = this.animator.playGesture(g);
    if (g !== 'teclear') await done;
    return `Gesto: ${g}`;
  }

  pararGesto() {
    this.log('parar_gesto');
    this.animator.stopGesture();
  }

  cambiarEscena(nombre: string): Promise<string> {
    const s = check(nombre, ESCENAS, 'Escena') as Escena;
    this.log('cambiar_escena', s);
    // encadena cambios de escena para que no se solapen dos humos
    const run = this.sceneBusy.then(async () => {
      if (s === this.scene) return;
      await smoke(this.stage.effects, () => {
        // teclear solo tiene sentido en el escritorio: al cambiar de escena se deja
        if (this.animator.gestureName === 'teclear') this.animator.stopGesture();
        this.scene = s;
        renderScene(this.stage, s);
        this.animator.base = { ...SCENE_POSES[s] };
        this.animator.snapToBase();
        this.objects.setScene(s);
      });
    });
    this.sceneBusy = run.catch(() => undefined);
    return run.then(() => `Escena: ${s}`);
  }

  async mostrarObjetos(tipo: string, cantidad: number): Promise<string> {
    const t = check(tipo, TIPOS_OBJETO, 'Tipo de objeto') as TipoObjeto;
    const n = Math.floor(Number(cantidad));
    if (!Number.isFinite(n) || n < 1) throw new Error('La cantidad debe ser un número mayor que 0');
    this.log('mostrar_objetos', t, n);
    const added = await this.objects.show(t, n);
    const total = this.objects.list.length;
    if (added < n) return `Solo caben ${MAX_OBJETOS} objetos: añadidos ${added}. Total en pantalla: ${total}`;
    return `Añadidos ${added} (${t}). Total en pantalla: ${total}`;
  }

  async quitarObjetos(cantidad: number, tipo?: string): Promise<string> {
    const n = Math.floor(Number(cantidad));
    if (!Number.isFinite(n) || n < 1) throw new Error('La cantidad debe ser un número mayor que 0');
    const t = tipo ? (check(tipo, TIPOS_OBJETO, 'Tipo de objeto') as TipoObjeto) : undefined;
    this.log('quitar_objetos', n, t);
    const removed = await this.objects.remove(n, t);
    return `Quitados ${removed}. Quedan ${this.objects.list.length}`;
  }

  async mostrarCartel(texto: string): Promise<string> {
    this.log('mostrar_cartel', texto);
    await this.cartel.show(String(texto ?? ''));
    return this.cartel.text ? `Cartel: "${this.cartel.text}"` : 'Cartel quitado';
  }

  /** Quita todos los objetos y el cartel. */
  async limpiarObjetos(): Promise<string> {
    this.log('limpiar_objetos');
    await Promise.all([this.objects.clear(), this.cartel.hide()]);
    return 'Escena limpia';
  }
}
