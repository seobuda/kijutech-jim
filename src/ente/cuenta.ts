// «Tu cuenta» y, para quien administra, «Personas»: invitar, dar o quitar acceso y ver el gasto del día.
// Quien administra no ve aquí nada de lo que el ente recuerda de los demás.
import { apiFetch } from '../chat/session';
import type { Cuenta } from '../pin';
import { boton, botonSeguro } from './recuerdos';

interface Persona {
  id: string;
  nombre: string;
  usuario: string;
  dueno: boolean;
  activa: boolean;
  vista: number | null;
  uso: { usd: number; mensajes: number };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
async function pide<T>(url: string, cuerpo?: object): Promise<T> {
  const r = await apiFetch(url, cuerpo && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || 'No se ha podido. Prueba otra vez.');
  return d as T;
}

export class HojaCuenta {
  private hoja = el('div', 'ente-ajustes');

  constructor(private salir: () => Promise<void>) {
    this.hoja.hidden = true;
    this.hoja.setAttribute('role', 'dialog');
    this.hoja.setAttribute('aria-label', 'Tu cuenta');
    document.body.append(this.hoja);
  }
  private cierra = () => (this.hoja.hidden = true);
  private abre(...hijos: HTMLElement[]) {
    this.hoja.replaceChildren(...hijos, boton('Cerrar', this.cierra, 'accion cerrar'));
    this.hoja.hidden = false;
    this.hoja.scrollTop = 0;
  }

  cuenta(c: Cuenta) {
    const aviso = el('div', 'uso-avisos');
    aviso.setAttribute('role', 'status');
    const datos = el('a', 'accion', 'Descargar todo lo mío');
    datos.href = '/api/cuenta/datos';
    datos.download = 'mis-datos-del-ente.json';
    const hijos: HTMLElement[] = [el('h2', '', c.nombre), el('div', 'uso', `Usuario: ${c.usuario}`), datos];
    if (c.dueno) hijos.push(boton('Personas', () => void this.personas(), 'accion'));
    else {
      const clave = el('input');
      clave.type = 'password';
      clave.autocomplete = 'current-password';
      clave.placeholder = 'Tu clave, para borrar la cuenta';
      clave.setAttribute('aria-label', 'Tu clave');
      const borrar = botonSeguro('Borrar mi cuenta y mis recuerdos', '¿Seguro? No se puede deshacer', async () => {
        try {
          await pide('/api/cuenta/borrar', { clave: clave.value });
          await this.salir();
        } catch (err) {
          aviso.textContent = (err as Error).message;
        }
      }, 'accion tenue');
      hijos.push(clave, borrar);
    }
    this.abre(...hijos, aviso);
  }

  async personas() {
    let lista: Persona[];
    let invitadas: { nombre: string }[];
    try {
      ({ personas: lista, invitadas } = await pide<{ personas: Persona[]; invitadas: { nombre: string }[] }>('/api/personas'));
    } catch (err) {
      return this.abre(el('h2', '', 'Personas'), el('div', 'uso', (err as Error).message));
    }
    const enlace = el('div');
    enlace.setAttribute('role', 'status');
    const ensena = (codigo: string, nombre: string, para: string) => {
      const url = `${location.origin}/#invita=${codigo}`;
      const caja = el('div', 'enlace', url);
      const texto = el('div', 'uso', `Enlace para ${nombre}: ${para}. Vale una sola vez, durante siete días.`);
      const manda = boton('share' in navigator ? 'Compartir el enlace' : 'Copiar el enlace', async () => {
        try {
          if ('share' in navigator) await navigator.share({ text: `${nombre}, esta es tu entrada al Ente:`, url });
          else {
            await (navigator as Navigator).clipboard.writeText(url);
            manda.textContent = 'Copiado';
          }
        } catch {
          /* ha cerrado el menú de compartir: el enlace sigue a la vista */
        }
      }, 'accion');
      enlace.replaceChildren(texto, caja, manda);
      enlace.scrollIntoView({ block: 'nearest' });
    };
    const falla = (err: unknown) => enlace.replaceChildren(el('div', 'uso', (err as Error).message));

    const nombre = el('input');
    nombre.type = 'text';
    nombre.maxLength = 40;
    nombre.placeholder = 'Nombre de la persona';
    nombre.setAttribute('aria-label', 'Nombre de la persona');
    const invita = boton('Crear su enlace', async () => {
      const n = nombre.value.trim();
      if (!n) return nombre.focus();
      try {
        ensena((await pide<{ codigo: string }>('/api/personas', { nombre: n })).codigo, n, 'elige su usuario y su clave');
        nombre.value = '';
      } catch (err) {
        falla(err);
      }
    }, 'accion');

    const filas = lista.map((p) => {
      const caja = el('div', 'persona');
      const visto = p.vista ? `última vez el ${new Date(p.vista).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` : 'aún no ha entrado';
      caja.append(
        el('div', '', `${p.nombre} (${p.usuario})${p.activa ? '' : ': sin acceso'}`),
        el('div', 'cuando', `Hoy: ${p.uso.mensajes} mensajes, ${p.uso.usd.toLocaleString('es-ES', { maximumFractionDigits: 2 })} $ · ${visto}`),
      );
      if (p.dueno) return caja;
      const cambia = async (cuerpo: object) => {
        try {
          await pide(`/api/personas/${p.id}`, cuerpo);
          await this.personas();
        } catch (err) {
          falla(err);
        }
      };
      const botones = el('div', 'botones');
      if (p.activa) {
        botones.append(
          boton('Clave nueva', async () => {
            try {
              ensena((await pide<{ codigo: string }>(`/api/personas/${p.id}`, { clave: true })).codigo, p.nombre, 'elige otra clave');
            } catch (err) {
              falla(err);
            }
          }),
          boton('Quitar acceso', () => void cambia({ activa: false })),
        );
      } else {
        botones.append(boton('Dar acceso', () => void cambia({ activa: true })), botonSeguro('Borrar del todo', '¿Seguro? No se puede deshacer', () => void cambia({ borrar: true })));
      }
      caja.append(botones);
      return caja;
    });
    this.abre(
      el('h2', '', 'Personas'),
      el('div', 'uso', 'Cada una entra con su cuenta y solo ve sus recuerdos. Tú ves cuánto lo usa, no lo que habla.'),
      nombre,
      invita,
      enlace,
      ...filas,
      ...(invitadas.length ? [el('div', 'uso', `Invitadas que aún no han entrado: ${invitadas.map((i) => i.nombre).join(', ')}`)] : []),
    );
  }
}
