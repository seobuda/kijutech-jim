// Pantalla de entrada. Cuatro casos: ya hay sesión (solo "Empezar": hace falta un toque para el audio de
// iOS), entrar con usuario y clave, abrir una invitación (/#invita=…) y crear la primera cuenta con el PIN.
import { unlockAudio } from './audio';
import { enlacePendiente } from './ente/inventos/enlace';

export interface Cuenta {
  id: string;
  nombre: string;
  usuario: string;
  /** administra: invita a otras personas */
  dueno: boolean;
  ajustes: { cuaderno?: boolean; memoria?: boolean };
}
type Modo = 'empezar' | 'entrar' | 'invitado' | 'clave' | 'primera';

const post = (url: string, body: object) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) });

export function showPinScreen(): Promise<Cuenta> {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const screen = $('pin-screen');
  const form = $<HTMLFormElement>('pin-form');
  const nombre = $<HTMLInputElement>('nombre');
  const usuario = $<HTMLInputElement>('usuario');
  const clave = $<HTMLInputElement>('pin-input');
  const pin = $<HTMLInputElement>('pin-inicial');
  const btn = $<HTMLButtonElement>('pin-btn');
  const help = $('pin-help');
  const nota = $('pin-nota');
  const avisoDueno = $('pin-dueno');
  const error = $('pin-error');

  return new Promise(async (resolve) => {
    let cuenta: Cuenta | undefined;
    let modo: Modo = 'entrar';
    error.textContent = '';
    try {
      const s = (await (await fetch('/api/session', { credentials: 'same-origin' })).json()) as { ok: boolean; cuenta?: Cuenta; primera?: boolean };
      cuenta = s.ok ? s.cuenta : undefined;
      modo = cuenta ? 'empezar' : s.primera ? 'primera' : 'entrar';
    } catch {
      /* sin conexión: al entrar se dirá */
    }
    // el código va detrás de #: así no llega a ningún registro del servidor ni del proxy
    const codigo = /^#invita=([\w-]{20,64})$/.exec(location.hash)?.[1];
    if (codigo && modo !== 'primera') {
      const r = await post('/api/invitacion', { codigo }).catch(() => null);
      if (r?.ok) {
        const i = (await r.json()) as { nombre: string; usuario?: string };
        modo = i.usuario ? 'clave' : 'invitado';
        nombre.value = i.nombre;
        if (i.usuario) usuario.value = i.usuario;
      } else {
        error.textContent = 'Este enlace ya no vale. Pide otro.';
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
    const alta = modo === 'primera' || modo === 'invitado';
    nombre.hidden = !alta;
    usuario.hidden = modo === 'empezar';
    usuario.readOnly = modo === 'clave';
    clave.hidden = modo === 'empezar';
    clave.autocomplete = modo === 'entrar' ? 'current-password' : 'new-password';
    clave.placeholder = modo === 'entrar' ? 'Clave' : 'Clave nueva (8 o más)';
    pin.hidden = modo !== 'primera';
    nota.hidden = !alta;
    $('pin-sin-cuenta').hidden = modo !== 'entrar' || !enlacePendiente();
    avisoDueno.hidden = modo !== 'primera';
    help.textContent = {
      empezar: `Hola, ${cuenta?.nombre ?? ''}`,
      entrar: enlacePendiente() ? 'Entra con tu cuenta para abrir lo que te han compartido' : 'Entra con tu cuenta',
      invitado: `Hola, ${nombre.value}. Crea tu cuenta`,
      clave: 'Elige una clave nueva',
      primera: 'Crea la primera cuenta',
    }[modo];
    btn.textContent = modo === 'empezar' ? 'Empezar' : alta ? 'Crear mi cuenta' : 'Entrar';
    screen.hidden = false;
    if (modo !== 'empezar') (alta ? nombre : modo === 'clave' ? clave : usuario).focus();

    // se puede volver a mostrar (sesión caducada): cada vez con su propio oyente, que se quita al entrar
    const done = (c: Cuenta) => {
      form.removeEventListener('submit', onSubmit);
      screen.hidden = true;
      clave.value = pin.value = '';
      if (codigo) history.replaceState(null, '', location.pathname + location.search);
      resolve(c);
    };
    const onSubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      unlockAudio(); // dentro del gesto del usuario
      error.textContent = '';
      if (cuenta && modo === 'empezar') return done(cuenta);
      btn.disabled = true;
      try {
        const datos = { usuario: usuario.value, clave: clave.value };
        const r = modo === 'entrar' ? await post('/api/login', datos) : await post('/api/alta', { ...datos, nombre: nombre.value, codigo, pin: pin.value });
        const data = (await r.json().catch(() => ({}))) as { cuenta?: Cuenta; error?: string };
        if (r.ok && data.cuenta) done(data.cuenta);
        else {
          error.textContent = data.error || 'No se ha podido entrar';
          (r.status === 409 ? usuario : r.status === 401 && modo === 'primera' ? pin : clave).select();
        }
      } catch {
        error.textContent = 'No hay conexión con el servidor';
      } finally {
        btn.disabled = false;
      }
    };
    form.addEventListener('submit', onSubmit);
  });
}
