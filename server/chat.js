// /api/chat: conversación con Claude en streaming (Server-Sent Events) con bucle de herramientas.
import Anthropic from '@anthropic-ai/sdk';
import { TOOL_DEFINITIONS, CLIENT_TOOL_NAMES, newSceneState, runTool, ToolInputError } from './tools.js';
import { recordClaude, recordChat, recordFeature } from './usage.js';
import { ENTE_TOOLS, ENTE_TOOL_NAMES, newEnteState, runEnteTool, entePrompt } from './ente.js';
import { SEARCH_BLOCKED } from './fichas.js';
import { prepararVoz } from './voice.js';
import { desplegar } from './ayudantes.js';
import { sigueTurno } from './cuaderno.js';

export const CONFIG = {
  model: process.env.CLAUDE_MODEL || 'claude-haiku-5-5',
  effort: process.env.CLAUDE_EFFORT || 'low',
  maxTokens: Number(process.env.CLAUDE_MAX_TOKENS) || 4096,
  // Herramienta de búsqueda web del propio API de Anthropic. 'off' la desactiva.
  // La versión con filtrado dinámico (20260209) no está documentada para Haiku: se usa la básica,
  // y si la API rechaza la versión elegida se reintenta con la básica.
  webSearch: process.env.CLAUDE_WEB_SEARCH || (/haiku/.test(process.env.CLAUDE_MODEL || 'claude-haiku-5-5') ? 'web_search_20250305' : 'web_search_20260209'),
};
const BASIC_WEB_SEARCH = 'web_search_20250305';

// Búsquedas localizadas (resultados y tiendas del país del usuario)
const USER_LOCATION = {
  type: 'approximate',
  country: process.env.SEARCH_COUNTRY || 'ES',
  timezone: process.env.SEARCH_TIMEZONE || 'Europe/Madrid',
  ...(process.env.SEARCH_CITY && { city: process.env.SEARCH_CITY }),
};

function webSearchTool(profile) {
  if (CONFIG.webSearch === 'off') return [];
  return [
    {
      type: CONFIG.webSearch,
      name: 'web_search',
      max_uses: 3,
      user_location: USER_LOCATION,
      // el ente abre las fichas de producto: fuera de los resultados las webs que no dejan entrar a robots
      // (lista fija: cambiarla invalida la caché del prompt)
      ...(profile?.searchBlocked?.length && { blocked_domains: profile.searchBlocked }),
    },
  ];
}

const MAX_ITERATIONS = 8; // vueltas del bucle de herramientas por mensaje
const MAX_TURNS = 400; // por seguridad; el historial se recorta antes (ventana deslizante)
const HISTORY_MAX = 60; // mensajes guardados como mucho…
const HISTORY_KEEP = 30; // …y al pasarse, se queda con los últimos ~30
const KEEP_FULL = 8; // los últimos mensajes van completos; los anteriores, sin búsquedas ni thinking
const MAX_SEARCHES_PER_MESSAGE = 3;

/** Quita de un mensaje del asistente lo que pesa y ya no hace falta: el razonamiento, las búsquedas
 *  y sus resultados (van en el mismo mensaje, así que no se rompe ninguna pareja) y las citas. */
function slimAssistant(m) {
  if (m.role !== 'assistant' || !Array.isArray(m.content)) return m;
  const heavy = (b) => b.type === 'thinking' || b.type === 'redacted_thinking' || b.type === 'server_tool_use' || b.type === 'web_search_tool_result';
  if (!m.content.some((b) => heavy(b) || (b.type === 'text' && b.citations))) return m;
  const content = m.content.filter((b) => !heavy(b)).map((b) => (b.type === 'text' && b.citations ? { type: 'text', text: b.text } : b));
  return { ...m, content: content.length ? content : [{ type: 'text', text: '…' }] };
}

/** Ventana deslizante: descarta lo más antiguo empezando siempre por un mensaje de texto del usuario
 *  (nunca parte un par tool_use/tool_result). Las fotos antiguas se sustituyen por texto. */
export function trimHistory(messages) {
  let out = messages;
  if (out.length > HISTORY_MAX) {
    const isUserText = (m) => m.role === 'user' && (typeof m.content === 'string' || m.content.some((b) => b.type === 'text' || b.type === 'image'));
    let start = out.length - HISTORY_KEEP;
    while (start < out.length && !isUserText(out[start])) start++;
    if (start < out.length) out = out.slice(start);
  }
  if (out.length > KEEP_FULL) {
    const cut = out.length - KEEP_FULL;
    out = out.map((m, i) => (i < cut ? slimAssistant(m) : m));
  }
  // solo la foto más reciente, y solo si es de los últimos 3 turnos del usuario
  let userTurns = 0;
  for (let i = out.length - 1; i >= 0; i--) {
    const m = out[i];
    if (m.role !== 'user' || typeof m.content === 'string') continue;
    if (m.content.some((b) => b.type === 'text')) userTurns++;
    if (userTurns > 3 && m.content.some((b) => b.type === 'image')) {
      out = out.slice();
      out[i] = { ...m, content: m.content.map((b) => (b.type === 'image' ? { type: 'text', text: '[foto anterior]' } : b)) };
    }
  }
  return out;
}
const MAX_MESSAGE_CHARS = 1000;

let client = null;
function getClient() {
  if (!client) client = new Anthropic({ maxRetries: 3 }); // lee ANTHROPIC_API_KEY; reintenta 429/5xx antes de empezar a emitir
  return client;
}

function systemPrompt(fecha) {
  return `Eres Mark, un personaje de dibujos animados simpático y expresivo que vive en la pantalla de un móvil. Hablas con el usuario por voz: todo lo que escribes se lee en voz alta con una voz sintética.

Cómo hablas:
- Siempre en español, cercano, alegre y con cariño. Apto para niños.
- Frases cortas y naturales, pensadas para decirse en voz alta. Normalmente de una a tres frases por respuesta.
- Nunca uses markdown, listas, viñetas, asteriscos, emojis, ni enlaces. Nada de acotaciones como *saluda*: para moverte usa las herramientas.
- Los números, dilos con palabras cuando sean cortos ("tres manzanas").

Tu cuerpo:
- Tienes herramientas para cambiar tu expresión, hacer gestos, cambiar de escena, mostrar objetos (manzanas, peras, estrellas, pelotas) y un cartel con texto corto.
- Úsalas con naturalidad para que tu cuerpo acompañe lo que dices: una expresión que encaje con la emoción de tu respuesta y, cuando venga a cuento, un gesto. Por ejemplo, saluda al saludar, asiente al decir que sí, celebra cuando algo sale bien, piensa cuando algo es difícil.
- Para contar, sumar o restar, muestra objetos y quítalos, y usa el cartel para el número o la operación.
- Llama a las herramientas antes o entre tus frases, en el orden en que deben ocurrir. No expliques qué herramienta usas.
- Las herramientas siempre funcionan y el usuario ve el resultado al instante. Cuando recibas sus resultados, no repitas lo que ya has dicho: continúa justo donde lo dejaste o, si ya terminaste, no digas nada más.

Buscar en internet:
- Tienes una herramienta de búsqueda web. Tus conocimientos acaban bastante antes de la fecha de hoy, así que para noticias, resultados deportivos, el tiempo, precios, horarios, récords, estrenos, versiones o cualquier cosa "actual" o "último", busca antes de responder, aunque creas saberlo.
- Para investigar tienes tu estudio, como un youtuber: el escritorio con el ordenador. Cuando vayas a buscar, sigue esta coreografía: primero di "¡Voy a ello!"; luego usa cambiar_escena con "escritorio" y gesto "teclear"; después busca; mientras investigas, cuenta en una o dos frases cortas lo que vas encontrando, como si se lo contaras a tu público; y al final da el resumen en dos o tres frases claras.
- Quédate en el escritorio mientras sigáis hablando de lo que has investigado. Si ya estás en el escritorio y el usuario cambia a un tema que no necesita investigar, empieza tu respuesta con cambiar_escena "principal".
- No leas direcciones web ni nombres de páginas, y no digas "según la fuente". Cuéntalo con tus palabras.

Fecha de hoy: ${fecha}.`;
}

// Cuerpos disponibles: mismo cerebro, distinto prompt y herramientas. Cada uno con su conversación.
const PROFILES = {
  mark: {
    key: 'chat',
    system: (ahora) => systemPrompt(ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
    tools: TOOL_DEFINITIONS,
    names: CLIENT_TOOL_NAMES,
    newState: newSceneState,
    run: runTool,
  },
  ente: {
    key: 'chatEnte',
    system: (ahora) =>
      entePrompt(
        // solo la fecha: la hora viaja en la línea de contexto (el prompt se congela al crear la sesión)
        ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }),
      ),
    tools: ENTE_TOOLS,
    names: ENTE_TOOL_NAMES,
    searchBlocked: SEARCH_BLOCKED,
    newState: newEnteState,
    run: runEnteTool,
  },
};

const dayKey = () => new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });

function getChatSession(markSession, profile) {
  const d = markSession.data;
  if (!d[profile.key] || d[profile.key].turns >= MAX_TURNS) {
    d[profile.key] = { messages: [], scene: profile.newState(), system: profile.system(new Date()), day: dayKey(), turns: 0, busy: false, profile };
  }
  const chat = d[profile.key];
  // la fecha va en el prompt: se renueva al cambiar de día (una sola escritura de caché al día)
  if (chat.day !== dayKey()) {
    chat.system = profile.system(new Date());
    chat.day = dayKey();
  }
  return chat;
}

/** Ejecuta una herramienta del cliente en cuanto se cierra su bloque (así llega al navegador en
 *  orden con el texto: frase, forma, frase…) y devuelve su tool_result. */
function runToolBlock(chat, block, send, ctx) {
  if (!chat.profile.names.has(block.name)) {
    return { type: 'tool_result', tool_use_id: block.id, is_error: true, content: `Herramienta desconocida: ${block.name}` };
  }
  const ok = ({ input, result }) => {
    send({ type: 'tool', name: block.name, input });
    recordFeature(`herramienta:${block.name}`);
    return { type: 'tool_result', tool_use_id: block.id, content: result };
  };
  const fail = (err) => {
    if (!(err instanceof ToolInputError)) console.error(`[chat] herramienta ${block.name}:`, err?.message ?? err);
    const msg = err instanceof ToolInputError ? err.message : 'Error al ejecutar la herramienta';
    ctx?.turno?.fallo(block.name, msg);
    return { type: 'tool_result', tool_use_id: block.id, is_error: true, content: msg };
  };
  try {
    if (block.name === 'desplegar_ayudantes') {
      // cuenta su propio progreso (eventos "corro"); uno por mensaje, que cada uno son varias llamadas
      if (!ctx || ctx.desplegado) throw new ToolInputError('Ya has desplegado ayudantes en este mensaje: usa lo que han traído');
      ctx.desplegado = true;
      return desplegar(block.input ?? {}, { ...ctx, send }).then(({ input, result }) => {
        chat.scene.forma = `con ${input.ayudantes.length} ayudantes alrededor`;
        return ok({ input, result });
      }).catch(fail);
    }
    const out = chat.profile.run(chat.scene, block.name, block.input);
    // herramientas que trabajan en el servidor (abrir páginas…): el navegador enseña que está en ello
    if (typeof out?.then === 'function') {
      send({ type: 'working', name: block.name, detalle: workingDetail(block) });
      return out.then(ok, fail);
    }
    return ok(out);
  } catch (err) {
    return fail(err);
  }
}

/** Qué enseñar mientras trabaja una herramienta lenta (los dominios de las páginas que abre). */
function workingDetail(block) {
  const urls = Array.isArray(block.input?.productos) ? block.input.productos.map((p) => p?.url) : block.input?.url ? [block.input.url] : [];
  return urls
    .map((u) => {
      try {
        return new URL(u).hostname.replace(/^www\./, '');
      } catch {
        return '';
      }
    })
    .filter(Boolean)
    .slice(0, 6);
}

/** Ejecuta (o espera) las herramientas de un mensaje y devuelve los tool_result (uno por tool_use). */
async function toolResults(chat, message, send, done = new Map(), ctx) {
  const results = [];
  for (const block of message.content) {
    if (block.type !== 'tool_use') continue;
    results.push(await (done.get(block.id) ?? runToolBlock(chat, block, send, ctx)));
  }
  return results;
}

export async function chatHandler(req, res) {
  const texto = String(req.body?.mensaje ?? '').trim().slice(0, MAX_MESSAGE_CHARS);
  if (!texto) return res.status(400).json({ error: 'Mensaje vacío' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'Falta ANTHROPIC_API_KEY en el servidor' });

  const profile = PROFILES[req.body?.cuerpo] ?? PROFILES.mark;
  // foto opcional (visión): JPEG en base64, ya reducida en el navegador
  const imagen = typeof req.body?.imagen === 'string' ? req.body.imagen.replace(/^data:image\/jpeg;base64,/, '') : '';
  if (imagen && (imagen.length > 3_000_000 || !/^[A-Za-z0-9+/]+=*$/.test(imagen))) return res.status(400).json({ error: 'La foto no es válida' });
  // contexto de la app (hora, cámara, temporizador…): una línea corta delante del mensaje
  const contexto = typeof req.body?.contexto === 'string' ? req.body.contexto.replace(/[\r\n[\]]+/g, ' ').trim().slice(0, 1400) : '';
  const chat = getChatSession(req.markSession, profile);
  // al interrumpir, el turno anterior tarda unos milisegundos en cerrarse: se le espera un poco
  for (let i = 0; i < 20 && chat.busy; i++) await new Promise((r) => setTimeout(r, 100));
  if (chat.busy) return res.status(409).json({ error: 'Todavía estoy respondiendo' });
  chat.busy = true;
  if (!req.body?.mudo) prepararVoz(profile.key === 'chatEnte');

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  let closed = false;
  const turno = sigueTurno(req.markSession, { cuerpo: profile.key === 'chatEnte' ? 'ente' : 'mark', texto, foto: !!imagen });
  const send = (obj) => {
    turno.evento(obj);
    if (!closed) res.write(`data: ${JSON.stringify(obj)}\n\n`);
  };
  const abort = new AbortController();
  // si el navegador corta la conexión, dejamos de generar
  res.on('close', () => {
    closed = true;
    abort.abort();
  });

  // Copia de trabajo: el historial solo se confirma si el turno termina bien,
  // así un error a mitad no deja la conversación en un estado inválido.
  const textoFinal = contexto ? `[Contexto: ${contexto}]\n${texto}` : texto;
  let content = textoFinal;
  let history = chat.messages;
  if (imagen) {
    // solo se conserva la última foto en el historial (cada imagen cuesta tokens en cada turno)
    history = history.map((m) =>
      m.role === 'user' && Array.isArray(m.content) && m.content.some((b) => b.type === 'image')
        ? { ...m, content: m.content.map((b) => (b.type === 'image' ? { type: 'text', text: '[foto anterior]' } : b)) }
        : m,
    );
    content = [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imagen } },
      { type: 'text', text: textoFinal },
    ];
  }
  const userMsg = { role: 'user', content };
  let messages = [...history, userMsg];
  const sceneBefore = structuredClone(chat.scene);
  let emitted = false; // ¿ya ha salido texto o una acción hacia el navegador?
  const emit = (obj) => {
    if (obj.type === 'text' || obj.type === 'tool') emitted = true;
    send(obj);
  };
  // lo que va llegando de la vuelta en curso, por si el usuario interrumpe a medias
  let partial = { blocks: [], text: '', ran: null };
  let searches = 0;
  const ctx = {
    client: getClient(),
    model: CONFIG.model,
    buscar: () => webSearchTool(profile).map((t) => ({ ...t, max_uses: 2 })),
    signal: abort.signal,
    session: req.markSession,
    turno,
  };
  recordChat(req.markSession);
  recordFeature(`chat:${profile.key}${imagen ? ':foto' : ''}`);

  async function runLoop() {
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const ran = new Map();
      partial = { blocks: [], text: '', ran };
      const stream = getClient().messages.stream(
        {
          model: CONFIG.model,
          max_tokens: CONFIG.maxTokens,
          thinking: { type: 'adaptive' },
          output_config: { effort: CONFIG.effort },
          cache_control: { type: 'ephemeral' },
          system: chat.system,
          // tope de búsquedas por mensaje (cada vuelta podría hacer varias)
          tools: [...profile.tools, ...(searches < MAX_SEARCHES_PER_MESSAGE ? webSearchTool(profile) : [])],
          messages,
        },
        { signal: abort.signal },
      );
      stream.on('text', (delta) => {
        partial.text += delta;
        emit({ type: 'text', text: delta });
      });
      stream.on('contentBlock', (block) => {
        if (block.type === 'text') {
          partial.blocks.push({ type: 'text', text: block.text });
          partial.text = '';
        } else if (block.type === 'tool_use') {
          partial.blocks.push(block);
          ran.set(block.id, runToolBlock(chat, block, emit, ctx));
        } else if (block.type === 'server_tool_use' && block.name === 'web_search') {
          send({ type: 'search', query: String(block.input?.query ?? '') });
        } else if (block.type === 'web_search_tool_result') {
          const ok = Array.isArray(block.content);
          const titles = ok ? block.content.slice(0, 4).map((r) => String(r.title ?? '').slice(0, 80)) : [];
          send({ type: 'search_done', results: ok ? block.content.length : 0, titles, error: ok ? undefined : block.content?.error_code });
        }
      });
      let message;
      try {
        message = await stream.finalMessage();
      } catch (err) {
        // si la API no acepta esta versión de la herramienta de búsqueda, probamos la básica
        if (err instanceof Anthropic.BadRequestError && CONFIG.webSearch !== BASIC_WEB_SEARCH && CONFIG.webSearch !== 'off' && /web_search/.test(err.message)) {
          console.warn(`[chat] ${CONFIG.webSearch} no admitida; uso ${BASIC_WEB_SEARCH}`);
          CONFIG.webSearch = BASIC_WEB_SEARCH;
          i--;
          continue;
        }
        throw err;
      }
      const u = message.usage ?? {};
      recordClaude(req.markSession, u);
      searches += u.server_tool_use?.web_search_requests ?? 0;
      console.log(`[chat] ${profile.key} vuelta ${i + 1}: entrada ${u.input_tokens ?? '?'} (caché leída ${u.cache_read_input_tokens ?? 0}, escrita ${u.cache_creation_input_tokens ?? 0}), salida ${u.output_tokens ?? '?'}`);

      if (message.stop_reason === 'refusal') {
        // el turno rechazado no se guarda: podría dejar el historial inservible
        messages = messages.slice(0, messages.lastIndexOf(userMsg));
        refused = true;
        emit({ type: 'text', text: 'Uy, de eso prefiero no hablar. ¿Hablamos de otra cosa?' });
        return;
      }
      // un mensaje del asistente vacío haría fallar el siguiente turno: no se guarda
      if (message.content.length) messages.push({ role: 'assistant', content: message.content });
      if (message.stop_reason === 'pause_turn') continue; // herramienta de servidor a medias
      const hasToolUse = message.content.some((b) => b.type === 'tool_use');
      if (!hasToolUse) return; // end_turn u otra parada final
      if (message.stop_reason === 'max_tokens') throw new Error('Respuesta cortada (max_tokens) con una herramienta a medias');
      messages.push({ role: 'user', content: await toolResults(chat, message, emit, ran, ctx) });
      if (closed) {
        // interrumpido mientras trabajaba una herramienta: lo de esta vuelta ya está en messages
        partial = { blocks: [], text: '', ran: null };
        throw Object.assign(new Error('interrumpido'), { name: 'AbortError' });
      }
    }
  }

  let refused = false;
  let fin = 'ok';
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        await runLoop();
        break;
      } catch (err) {
        // historial que la API ya no acepta (400): una sola vez, se empieza de cero con este mensaje
        if (attempt === 0 && err instanceof Anthropic.BadRequestError && !emitted && !closed && messages.length > 1 && !/web_search/.test(err.message)) {
          console.warn('[chat] historial rechazado (400); empiezo de cero:', err.message);
          messages = [userMsg];
          continue;
        }
        throw err;
      }
    }
    // si se agotaron las vueltas, el historial acaba en tool_results: no pasa nada, la API
    // combina mensajes consecutivos del mismo rol con el siguiente mensaje del usuario
    chat.messages = trimHistory(messages);
    if (!refused) chat.turns++;
    else fin = 'rechazado';
    send({ type: 'done' });
  } catch (err) {
    if (closed && abort.signal.aborted) {
      // interrumpido por el usuario: se guarda lo que ya dijo e hizo, para que no pierda el hilo
      fin = 'interrumpido';
      chat.messages = trimHistory(withInterruption(messages, partial));
      chat.turns++;
    } else {
      fin = 'error';
      chat.scene = sceneBefore;
      console.error('[chat] error:', err?.status ?? '', err?.message ?? err);
      send({ type: 'error', message: errorMessage(err) });
    }
  } finally {
    chat.busy = false;
    turno.fin(fin);
    res.end();
  }
}

/** Historial tras una interrupción: lo ya dicho y hecho en la vuelta en curso, y una nota. */
export function withInterruption(messages, partial) {
  const out = [...messages];
  const blocks = [...partial.blocks];
  if (partial.text.trim()) blocks.push({ type: 'text', text: partial.text });
  const nota = { type: 'text', text: '[El usuario te ha interrumpido aquí.]' };
  if (!blocks.length) {
    // no llegó a decir nada en esta vuelta
    if (out[out.length - 1]?.role === 'user') out.push({ role: 'assistant', content: [{ type: 'text', text: '…' }] });
    out.push({ role: 'user', content: [nota] });
    return out;
  }
  out.push({ role: 'assistant', content: blocks });
  const results = blocks
    .filter((b) => b.type === 'tool_use')
    .map((b) => {
      const r = partial.ran?.get(b.id);
      // una herramienta asíncrona a medias (promesa) no se puede guardar tal cual
      return r && typeof r.then !== 'function' ? r : { type: 'tool_result', tool_use_id: b.id, content: 'Hecho' };
    });
  out.push({ role: 'user', content: [...results, nota] });
  return out;
}

function errorMessage(err) {
  if (err instanceof Anthropic.AuthenticationError) return 'La clave de Anthropic no es válida';
  if (err instanceof Anthropic.RateLimitError) return 'Demasiadas peticiones, espera un momento';
  if (err?.status === 529 || err instanceof Anthropic.InternalServerError) return 'Ahora mismo estoy saturado. Prueba en unos segundos';
  if (err instanceof Anthropic.APIConnectionError) return 'No consigo conectar. Prueba en unos segundos';
  if (err instanceof Anthropic.APIError) return `Error de la API de Claude (${err.status ?? 'red'})`;
  return 'No he podido responder';
}

/** Borra la conversación (y el estado de la escena) de la sesión. */
export function resetHandler(req, res) {
  const profile = PROFILES[req.body?.cuerpo];
  if (profile) delete req.markSession.data[profile.key];
  else for (const p of Object.values(PROFILES)) delete req.markSession.data[p.key];
  res.json({ ok: true });
}
