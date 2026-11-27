// Herramientas que mueven a Mark. Se ejecutan en el navegador, pero el servidor valida los
// argumentos y lleva una copia del estado de la escena (escena, objetos, cartel) para
// devolver a Claude un resultado inmediato y coherente.
import catalogo from '../shared/catalogo.json' with { type: 'json' };

const enumProp = (values, description) => ({ type: 'string', enum: values, description });

export const TOOL_DEFINITIONS = [
  {
    name: 'set_expresion',
    description:
      'Cambia la expresión de la cara de Mark. Úsala a menudo para que su cara acompañe lo que dice. ' +
      '"guiño" es un guiño rápido que vuelve solo a la expresión anterior.',
    input_schema: {
      type: 'object',
      properties: { nombre: enumProp(catalogo.expresiones, 'Expresión') },
      required: ['nombre'],
      additionalProperties: false,
    },
  },
  {
    name: 'gesto',
    description:
      'Hace que Mark haga un gesto con el cuerpo: saludar (agitar la mano), asentir (sí con la cabeza), ' +
      'negar (no con la cabeza), encogerse (de hombros, "no sé"), señalar (a su derecha, donde aparecen ' +
      'los objetos), celebrar (saltar con los brazos arriba), pensar (mano en la barbilla), teclear ' +
      '(escribir en el ordenador, sigue hasta el siguiente gesto o cambio de escena).',
    input_schema: {
      type: 'object',
      properties: { nombre: enumProp(catalogo.gestos, 'Gesto') },
      required: ['nombre'],
      additionalProperties: false,
    },
  },
  {
    name: 'cambiar_escena',
    description:
      'Cambia de escena con un efecto de humo. "principal": Mark de pie mirando al usuario. ' +
      '"escritorio": Mark sentado ante su ordenador.',
    input_schema: {
      type: 'object',
      properties: { nombre: enumProp(catalogo.escenas, 'Escena') },
      required: ['nombre'],
      additionalProperties: false,
    },
  },
  {
    name: 'mostrar_objetos',
    description:
      `Hace aparecer objetos junto a Mark. Se AÑADEN a los que ya hay (máximo ${catalogo.maxObjetos} en ` +
      'total). Ideal para contar, sumar y restar con niños.',
    input_schema: {
      type: 'object',
      properties: {
        tipo: enumProp(catalogo.tiposObjeto, 'Tipo de objeto'),
        cantidad: { type: 'integer', minimum: 1, maximum: catalogo.maxObjetos, description: 'Cuántos añadir' },
      },
      required: ['tipo', 'cantidad'],
      additionalProperties: false,
    },
  },
  {
    name: 'quitar_objetos',
    description: 'Quita los últimos objetos que aparecieron (con una animación). Opcionalmente solo de un tipo.',
    input_schema: {
      type: 'object',
      properties: {
        cantidad: { type: 'integer', minimum: 1, maximum: catalogo.maxObjetos, description: 'Cuántos quitar' },
        tipo: enumProp(catalogo.tiposObjeto, 'Tipo de objeto (opcional)'),
      },
      required: ['cantidad'],
      additionalProperties: false,
    },
  },
  {
    name: 'mostrar_cartel',
    description:
      `Muestra un cartel colgado sobre Mark con un texto MUY corto (máximo ${catalogo.maxCartel} caracteres), ` +
      'por ejemplo un número, una palabra clave o una operación como "3 + 2 = 5". Texto vacío lo quita.',
    input_schema: {
      type: 'object',
      properties: { texto: { type: 'string', description: 'Texto del cartel' } },
      required: ['texto'],
      additionalProperties: false,
    },
  },
  {
    name: 'limpiar_objetos',
    description: 'Quita todos los objetos y el cartel.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
].map((t) => ({ ...t, eager_input_streaming: true }));

export const CLIENT_TOOL_NAMES = new Set(TOOL_DEFINITIONS.map((t) => t.name));

/** Estado de la escena que el servidor mantiene por sesión. */
export function newSceneState() {
  return { escena: 'principal', objetos: [], cartel: '' };
}

class ToolInputError extends Error {}

function oneOf(value, list, what) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!list.includes(v)) throw new ToolInputError(`${what} no válido: "${value}". Válidos: ${list.join(', ')}`);
  return v;
}

function count(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new ToolInputError('La cantidad debe ser un entero mayor que 0');
  return n;
}

/**
 * Valida y "ejecuta" una herramienta sobre el estado del servidor.
 * Devuelve { input, result } con el input normalizado (para el navegador) y el texto para Claude.
 * Lanza ToolInputError si los argumentos no son válidos.
 */
export function runTool(state, name, rawInput) {
  const input = rawInput && typeof rawInput === 'object' ? rawInput : {};
  switch (name) {
    case 'set_expresion': {
      const nombre = oneOf(input.nombre, catalogo.expresiones, 'Expresión');
      return { input: { nombre }, result: `Hecho: expresión ${nombre}` };
    }
    case 'gesto': {
      const nombre = oneOf(input.nombre, catalogo.gestos, 'Gesto');
      return { input: { nombre }, result: `Hecho: gesto ${nombre}` };
    }
    case 'cambiar_escena': {
      const nombre = oneOf(input.nombre, catalogo.escenas, 'Escena');
      state.escena = nombre;
      return { input: { nombre }, result: `Hecho: escena ${nombre}` };
    }
    case 'mostrar_objetos': {
      const tipo = oneOf(input.tipo, catalogo.tiposObjeto, 'Tipo de objeto');
      const cantidad = count(input.cantidad);
      const added = Math.min(cantidad, catalogo.maxObjetos - state.objetos.length);
      for (let i = 0; i < added; i++) state.objetos.push(tipo);
      const total = state.objetos.length;
      const extra = added < cantidad ? ` Solo cabían ${added} (máximo ${catalogo.maxObjetos}).` : '';
      return { input: { tipo, cantidad }, result: `Añadidos ${added} (${tipo}).${extra} En pantalla: ${resumen(state)}.` };
    }
    case 'quitar_objetos': {
      const cantidad = count(input.cantidad);
      const tipo = input.tipo ? oneOf(input.tipo, catalogo.tiposObjeto, 'Tipo de objeto') : undefined;
      let removed = 0;
      for (let i = state.objetos.length - 1; i >= 0 && removed < cantidad; i--) {
        if (!tipo || state.objetos[i] === tipo) {
          state.objetos.splice(i, 1);
          removed++;
        }
      }
      return { input: tipo ? { cantidad, tipo } : { cantidad }, result: `Quitados ${removed}. En pantalla: ${resumen(state)}.` };
    }
    case 'mostrar_cartel': {
      let texto = String(input.texto ?? '').trim().replace(/\s+/g, ' ');
      if (texto.length > catalogo.maxCartel) texto = texto.slice(0, catalogo.maxCartel - 1).trimEnd() + '…';
      state.cartel = texto;
      return { input: { texto }, result: texto ? `Cartel: "${texto}"` : 'Cartel quitado' };
    }
    case 'limpiar_objetos':
      state.objetos = [];
      state.cartel = '';
      return { input: {}, result: 'Objetos y cartel quitados' };
    default:
      throw new ToolInputError(`Herramienta desconocida: ${name}`);
  }
}

function resumen(state) {
  if (!state.objetos.length) return 'nada';
  const counts = {};
  for (const o of state.objetos) counts[o] = (counts[o] || 0) + 1;
  return Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ');
}

export { ToolInputError };
