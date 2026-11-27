// Panel de pruebas en /debug: un botón para cada capacidad de Mark.
import { EXPRESIONES } from './character/expressions';
import { GESTOS } from './character/gestures';
import { ESCENAS } from './scene/scenes';
import { TIPOS_OBJETO } from './scene/objects';
import { ESTADOS, type MarkController } from './controller';

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ñ/g, 'n');

export function mountDebugPanel(ctrl: MarkController) {
  const panel = document.createElement('section');
  panel.id = 'debug';
  const bottom = document.getElementById('bottom')!;
  bottom.prepend(panel);

  const toggle = document.createElement('button');
  toggle.id = 'debug-toggle';
  toggle.textContent = '🛠 Panel de pruebas';
  panel.append(toggle);
  const body = document.createElement('div');
  body.id = 'debug-body';
  panel.append(body);
  toggle.onclick = () => body.toggleAttribute('hidden');

  const run = (fn: () => unknown) => async () => {
    try {
      await fn();
    } catch (e) {
      console.warn(e);
    }
  };

  const group = (title: string, items: string[], prefix: string, fn: (v: string) => unknown) => {
    const g = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    g.append(legend);
    for (const it of items) {
      const b = document.createElement('button');
      b.textContent = it;
      b.dataset.testid = `dbg-${prefix}-${slug(it)}`;
      b.onclick = run(() => fn(it));
      g.append(b);
    }
    body.append(g);
    return g;
  };

  group('Estado', ESTADOS, 'estado', (v) => ctrl.setState(v as never));
  group('Expresión', [...EXPRESIONES], 'expresion', (v) => ctrl.setExpresion(v));
  const gg = group('Gesto', [...GESTOS], 'gesto', (v) => ctrl.gesto(v));
  const stop = document.createElement('button');
  stop.textContent = '⏹ parar';
  stop.dataset.testid = 'dbg-gesto-parar';
  stop.onclick = () => ctrl.pararGesto();
  gg.append(stop);
  group('Escena', [...ESCENAS], 'escena', (v) => ctrl.cambiarEscena(v));

  // Objetos
  const og = document.createElement('fieldset');
  og.innerHTML = '<legend>Objetos</legend>';
  const sel = document.createElement('select');
  sel.dataset.testid = 'dbg-obj-tipo';
  for (const t of TIPOS_OBJETO) sel.add(new Option(t, t));
  const num = document.createElement('input');
  num.type = 'number';
  num.min = '1';
  num.max = '12';
  num.value = '3';
  num.dataset.testid = 'dbg-obj-cantidad';
  const mk = (label: string, id: string, fn: () => unknown) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.dataset.testid = id;
    b.onclick = run(fn);
    og.append(b);
  };
  og.append(sel, num);
  mk('Mostrar', 'dbg-obj-mostrar', () => ctrl.mostrarObjetos(sel.value, Number(num.value)));
  mk('Quitar', 'dbg-obj-quitar', () => ctrl.quitarObjetos(Number(num.value)));
  mk('Limpiar', 'dbg-obj-limpiar', () => ctrl.limpiarObjetos());
  body.append(og);

  // Cartel
  const cg = document.createElement('fieldset');
  cg.innerHTML = '<legend>Cartel</legend>';
  const txt = document.createElement('input');
  txt.type = 'text';
  txt.value = '¡Hola, amigo!';
  txt.dataset.testid = 'dbg-cartel-texto';
  const cb = document.createElement('button');
  cb.textContent = 'Mostrar cartel';
  cb.dataset.testid = 'dbg-cartel-mostrar';
  cb.onclick = run(() => ctrl.mostrarCartel(txt.value));
  cg.append(txt, cb);
  body.append(cg);
}
