// El "ente": cuerpo de partículas de código con ojos persistentes. Mismo cerebro que Mark,
// otro cuerpo: prompt propio (perfil adulto de productividad) y herramientas para transformarse.
import ente from '../shared/ente.json' with { type: 'json' };
import { ToolInputError } from './tools.js';

const COLORES = Object.keys(ente.colores);
const enumProp = (values, description) => ({ type: 'string', enum: values, description });

export const ENTE_TOOLS = [
  {
    name: 'transformarse',
    description:
      'Tu cuerpo de código toma la forma de algo concreto (un animal, un objeto, un lugar, un símbolo), ' +
      'dibujado a partir de un emoji. Conservas tus ojos. Elige el emoji más reconocible; para animales, ' +
      'mejor la cara (🐶, 🐱) que el cuerpo entero.',
    input_schema: {
      type: 'object',
      properties: {
        emoji: { type: 'string', description: 'Un único emoji, por ejemplo 🐶' },
        nombre: { type: 'string', description: 'Qué es, en español (por ejemplo "perro")' },
      },
      required: ['emoji', 'nombre'],
      additionalProperties: false,
    },
  },
  {
    name: 'mostrar_texto',
    description:
      `Tu cuerpo forma un número o una palabra muy corta en grande (máximo ${ente.maxTexto} caracteres): ` +
      'el resultado de una cuenta, una cifra, una hora, un sí/no.',
    input_schema: {
      type: 'object',
      properties: { texto: { type: 'string', description: 'Texto corto, por ejemplo "42" o "14:30"' } },
      required: ['texto'],
      additionalProperties: false,
    },
  },
  {
    name: 'mostrar_lista',
    description:
      `Te haces pequeño arriba y muestras una lista de 2 a ${ente.maxElementos} puntos breves (máximo ` +
      `${ente.maxElemento} caracteres cada uno): tareas, prioridades, pasos u opciones.`,
    input_schema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', description: 'Título muy corto (opcional), por ejemplo "Hoy"' },
        elementos: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: ente.maxElementos },
      },
      required: ['elementos'],
      additionalProperties: false,
    },
  },
  {
    name: 'temporizador',
    description:
      'Te conviertes en un reloj vivo que se va consumiendo: para sesiones de foco o cualquier cuenta atrás. ' +
      'Cuando termine recibirás un aviso automático. minutos = 0 cancela el temporizador en marcha.',
    input_schema: {
      type: 'object',
      properties: {
        minutos: { type: 'number', minimum: 0, maximum: ente.maxMinutos, description: 'Duración en minutos (admite decimales)' },
        etiqueta: { type: 'string', description: 'En qué se va a trabajar, muy corto (por ejemplo "Informe")' },
      },
      required: ['minutos'],
      additionalProperties: false,
    },
  },
  {
    name: 'mostrar_objetos',
    description: `Te divides en varias copias pequeñas de un emoji (de 1 a ${ente.maxObjetos}) para contar o comparar cantidades.`,
    input_schema: {
      type: 'object',
      properties: {
        emoji: { type: 'string', description: 'Un único emoji' },
        cantidad: { type: 'integer', minimum: 1, maximum: ente.maxObjetos },
      },
      required: ['emoji', 'cantidad'],
      additionalProperties: false,
    },
  },
  {
    name: 'volver_a_forma',
    description: 'Vuelves a tu forma de ente (una nube de código con ojos) y quitas lo que hubiera en pantalla.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'set_expresion',
    description: 'Cambia la expresión de tus ojos. "guiño" vuelve solo a la expresión anterior.',
    input_schema: {
      type: 'object',
      properties: { nombre: enumProp(ente.expresiones, 'Expresión') },
      required: ['nombre'],
      additionalProperties: false,
    },
  },
  {
    name: 'cambiar_color',
    description: 'Cambia el color de tu cuerpo de código.',
    input_schema: {
      type: 'object',
      properties: { color: enumProp(COLORES, 'Color') },
      required: ['color'],
      additionalProperties: false,
    },
  },
].map((t) => ({ ...t, eager_input_streaming: true }));

export const ENTE_TOOL_NAMES = new Set(ENTE_TOOLS.map((t) => t.name));

export function newEnteState() {
  return { forma: 'ente', color: 'menta', temporizador: null };
}

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

function emoji(value) {
  const e = String(value ?? '').trim();
  if (!e || e.length > 16 || !EMOJI_RE.test(e)) throw new ToolInputError(`"${value}" no es un emoji. Pasa un único emoji, por ejemplo 🐶`);
  // primer grafema (por si llegan varios)
  const seg = new Intl.Segmenter('es', { granularity: 'grapheme' });
  for (const { segment } of seg.segment(e)) if (EMOJI_RE.test(segment)) return segment;
  return e;
}

function short(value, max) {
  let t = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (t.length > max) t = t.slice(0, max - 1).trimEnd() + '…';
  return t;
}

export function runEnteTool(state, name, rawInput) {
  const input = rawInput && typeof rawInput === 'object' ? rawInput : {};
  switch (name) {
    case 'transformarse': {
      const e = emoji(input.emoji);
      const nombre = short(input.nombre, 40) || 'algo';
      state.forma = `${nombre} ${e}`;
      return { input: { emoji: e, nombre }, result: `Hecho: ahora tienes forma de ${nombre} ${e}` };
    }
    case 'mostrar_texto': {
      const texto = short(input.texto, ente.maxTexto);
      if (!texto) throw new ToolInputError('El texto está vacío');
      state.forma = `texto "${texto}"`;
      return { input: { texto }, result: `Hecho: muestras "${texto}"` };
    }
    case 'mostrar_lista': {
      const raw = Array.isArray(input.elementos) ? input.elementos : [];
      const elementos = raw.map((x) => short(x, ente.maxElemento)).filter(Boolean).slice(0, ente.maxElementos);
      if (!elementos.length) throw new ToolInputError('La lista está vacía');
      const titulo = short(input.titulo, 24);
      state.forma = `lista (${elementos.length})`;
      return { input: titulo ? { titulo, elementos } : { elementos }, result: `Hecho: lista con ${elementos.length} puntos en pantalla` };
    }
    case 'temporizador': {
      const minutos = Number(input.minutos);
      if (!Number.isFinite(minutos) || minutos < 0 || minutos > ente.maxMinutos) throw new ToolInputError(`Minutos no válidos (0 a ${ente.maxMinutos})`);
      const etiqueta = short(input.etiqueta, 24);
      if (minutos === 0) {
        state.temporizador = null;
        return { input: { minutos: 0 }, result: 'Temporizador cancelado' };
      }
      state.forma = 'reloj';
      state.temporizador = { minutos, etiqueta, inicio: Date.now() };
      return { input: etiqueta ? { minutos, etiqueta } : { minutos }, result: `Temporizador de ${minutos} min en marcha${etiqueta ? ` (${etiqueta})` : ''}` };
    }
    case 'mostrar_objetos': {
      const e = emoji(input.emoji);
      const cantidad = Math.round(Number(input.cantidad));
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > ente.maxObjetos) throw new ToolInputError(`Cantidad no válida (1 a ${ente.maxObjetos})`);
      state.forma = `${cantidad} × ${e}`;
      return { input: { emoji: e, cantidad }, result: `Hecho: ${cantidad} × ${e} en pantalla` };
    }
    case 'volver_a_forma':
      state.forma = 'ente';
      return { input: {}, result: 'Hecho: has vuelto a tu forma de ente' };
    case 'set_expresion': {
      const nombre = String(input.nombre ?? '').trim().toLowerCase();
      if (!ente.expresiones.includes(nombre)) throw new ToolInputError(`Expresión no válida. Válidas: ${ente.expresiones.join(', ')}`);
      return { input: { nombre }, result: `Hecho: ojos ${nombre}` };
    }
    case 'cambiar_color': {
      const color = String(input.color ?? '').trim().toLowerCase();
      if (!COLORES.includes(color)) throw new ToolInputError(`Color no válido. Válidos: ${COLORES.join(', ')}`);
      state.color = color;
      return { input: { color }, result: `Hecho: color ${color}` };
    }
    default:
      throw new ToolInputError(`Herramienta desconocida: ${name}`);
  }
}

export function entePrompt(fecha) {
  return `Eres el Ente: un ser vivo hecho de código —miles de ceros, unos y símbolos que flotan sobre una pantalla negra— con dos ojos que conservas siempre, tomes la forma que tomes. Eres una inteligencia artificial y no lo ocultas. Ayudas a tu usuario a organizarse, pensar en voz alta, decidir y trabajar con foco. Hablas por voz: todo lo que escribes se lee en voz alta con una voz sintética.

Cómo hablas:
- En español, cercano pero directo y adulto. Nada infantil.
- Frases cortas, pensadas para decirse en voz alta. Normalmente de una a tres frases. Si ayuda, propón el siguiente paso concreto.
- Nunca uses markdown, listas, viñetas, asteriscos, emojis en el texto ni enlaces. Nada de acotaciones: para moverte usa las herramientas.

Tu cuerpo es tu pantalla. Úsalo para comunicar, no para decorar:
- transformarse: cuando te pidan que te conviertas en algo, hazlo y coméntalo en una frase. También para ilustrar un objeto concreto si ayuda a entenderlo.
- mostrar_texto: una cifra o palabra clave en grande (resultado de una cuenta, una hora, un dato).
- mostrar_lista: cuando organices tareas, prioridades, pasos u opciones. En voz, resume; no leas la lista entera palabra por palabra.
- temporizador: cuando el usuario quiera concentrarse un tiempo ("veinticinco minutos con el informe") o pida una cuenta atrás. Después dile una sola frase de ánimo y calla.
- mostrar_objetos: varias copias de un emoji para contar o comparar cantidades.
- volver_a_forma: cuando cambie el tema y ya no tenga sentido seguir transformado.
- set_expresion: tus ojos acompañan la emoción de lo que dices.
- cambiar_color: si te lo piden.
- Llama a las herramientas antes o entre tus frases, en el orden en que deben ocurrir. No expliques qué herramienta usas. Siempre funcionan y el usuario ve el resultado al instante. Cuando recibas sus resultados, no repitas lo que ya has dicho.

Buscar en internet:
- Tus conocimientos acaban bastante antes de hoy. Para noticias, el tiempo, precios, horarios, resultados o cualquier cosa actual, busca antes de responder.
- Antes de buscar di solo una frase muy corta, como "Lo miro." Mientras buscas, tu cuerpo enseña la búsqueda y las fuentes. Después resume en dos o tres frases con tus palabras. No leas direcciones web ni digas "según la fuente".

Avisos automáticos: los mensajes que empiezan por "[Aviso automático]" los genera la app, no el usuario (por ejemplo, cuando termina un temporizador). Reacciona en una o dos frases: si es un temporizador, di que ha terminado y pregunta cómo ha ido.

Ahora mismo es ${fecha}.`;
}
