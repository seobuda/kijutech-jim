// Página /ente: el cuerpo de código con el mismo cerebro (Claude) y la misma voz que Mark.
import '../style.css';
import './ente.css';
import ente from '../../shared/ente.json';
import { diag, enableDiag } from '../diag';
import { audioSessionType, getAudioContext, installAudioKeepAlive, onAudioBlocked, unlockAudio } from '../audio';
import { showPinScreen } from '../pin';
import { onSessionExpired, apiFetch } from '../chat/session';
import { Product } from './product';
import { VoiceSpeaker } from '../chat/voice';
import { PushToTalk } from '../chat/mic';
import { HandsFree } from '../chat/handsfree';
import { Entity, type EnteExpression } from './entity';
import { Panel } from './panel';
import { Gallery } from './gallery';
import { Favorites, PriceWatch, Sheet } from './becario';
import { Avisos } from './avisos';
import { FocusTimer } from './timer';
import { EnteTalk } from './talk';
import { setupMotion } from './motion';
import { setupMood } from './mood';
import { FaceTracker, type HandGesture } from './face';
import { loadSvg, type ShapeSpec } from './shapes';
import { Sfx } from './sfx';
import { Ambient } from './ambient';
import { Life } from './life';
import { Games } from './games';
import { PhotoCapture, WANTS_TO_SEE } from './vision';
import { keepAwake, wakeStats } from './wake';
import { describeShape } from './entity';

const stage = document.getElementById('stage')!;
const entity = new Entity(stage);
entity.start();
const panel = new Panel(document.getElementById('ente-panel')!);
const timer = new FocusTimer(document.getElementById('ente-reloj')!);
const speaker = new VoiceSpeaker(entity);
speaker.cuerpo = 'ente';
// si la sesión caduca, se vuelve a pedir el PIN y se repite lo que fallaba
onSessionExpired(() => showPinScreen());
const talk = new EnteTalk(entity, speaker, panel, timer);
const gallery = new Gallery(stage);
talk.gallery = gallery;
// el becario: favoritos y precios vigilados (en este móvil), comparativas y documentos
const favs = new Favorites();
const watch = new PriceWatch();
const sheet = new Sheet(stage);
// recordatorios y avisos con la app cerrada (Web Push)
const avisos = new Avisos(watch);
avisos.onAlert = (msg, id) => {
  sfx.chime();
  sfx.vibrate([120, 80, 120]);
  talk.notify(msg, `aviso:${id}`);
};
watch.onChange = () => avisos.scheduleSync();
talk.becario = { sheet, favs, watch, stage, avisos };
gallery.isFav = (u) => favs.has(u);
gallery.isWatched = (u) => watch.has(u);
gallery.toggleFav = (p) => favs.toggle(p);
gallery.onFav = (p, on) => {
  sfx.chime();
  if (!on && gallery.modo === 'favoritos') gallery.refresh(favs.list);
  void p;
};
watch.onAlert = (msg) => talk.notify(msg, `precio:${msg}`);
const subtitle = document.getElementById('subtitulo')!;
// giroscopio: el permiso de iOS se pide en el toque de "Entrar" (o en el primer toque si falló)
const motion = setupMotion(entity);
{
  // la sacudida suena (traqueteo de glifos)
  const shake = entity.shake.bind(entity);
  entity.shake = () => {
    const before = entity.stats.shakes;
    shake();
    if (entity.stats.shakes > before) sfx.rattle();
  };
}
document.getElementById('pin-btn')!.addEventListener('click', () => motion.request(), true);
stage.addEventListener('pointerdown', () => motion.request());
const forceMood = setupMood(entity);
const face = new FaceTracker(entity);
let authenticated = false;
const isDebug = /\/debug\/?$/.test(location.pathname);
const sfx = new Sfx();
const SONIDOS_KEY = 'ente-sonidos-off';
let sonidosOff = false;
try {
  sonidosOff = localStorage.getItem(SONIDOS_KEY) === '1';
} catch {
  /* sin almacenamiento */
}
sfx.muted = speaker.muted || sonidosOff;
const ambient = new Ambient(entity);
const photo = new PhotoCapture();
const faceBtnEl = document.getElementById('mirame') as HTMLButtonElement;

/** Enciende la cámara frontal (seguir la cara y los gestos) si no lo está. */
async function ensureCamera(): Promise<string | null> {
  if (face.on) return null;
  faceBtnEl.classList.add('cargando');
  const err = await face.start();
  faceBtnEl.classList.remove('cargando');
  faceBtnEl.classList.toggle('activo', face.on);
  faceBtnEl.setAttribute('aria-pressed', String(face.on));
  return err;
}

const games = new Games({
  entity,
  face,
  sfx,
  shape: (s) => talk.shape(s),
  ensureCamera,
  say: (t) => (subtitle.textContent = t),
});

let lastGesture: { name: string; at: number } | null = null;

/** Línea de contexto que acompaña a cada mensaje: así Claude sabe qué pasa en la pantalla. */
function contextLine(): string {
  const now = new Date();
  const parts = [`hora local ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`];
  if (face.on) parts.push(`usuario delante de la cámara: ${entity.faceVisible ? 'sí' : 'no'}`);
  if (timer.running && timer.info) {
    const left = Math.ceil(timer.remainingMs / 60000);
    parts.push(`temporizador${timer.info.etiqueta ? ` "${timer.info.etiqueta}"` : ''}: quedan ${left} de ${timer.info.minutos} min`);
  }
  parts.push(`tu forma: ${entity.shapeKind}`);
  if (panel.kind === 'lista' && panel.items.length) parts.push(`lista en pantalla con ${panel.done.size}/${panel.items.length} tachados`);
  const gal = gallery.describe();
  if (gal) parts.push(gal);
  if (sheet.visible) parts.push(sheet.kind === 'documento' ? `documento en pantalla: "${sheet.titulo}"` : 'comparativa en pantalla');
  const fv = favs.describe();
  if (fv) parts.push(fv);
  const pw = watch.describe();
  if (pw) parts.push(pw);
  const rec = avisos.describe();
  if (rec) parts.push(rec);
  if (rec || pw) parts.push(`avisos con la app cerrada: ${avisos.pushActive ? 'sí' : 'no'}`);
  parts.push(`fecha local ${new Date().toLocaleDateString('sv-SE')} (${new Date().toLocaleDateString('es-ES', { weekday: 'long' })})`);
  if (lastGesture && performance.now() - lastGesture.at < 15000) parts.push(`último gesto: ${lastGesture.name}`);
  if (matchMedia('(orientation: landscape)').matches) parts.push('móvil en horizontal');
  if (talk.lastCancelMin) {
    parts.push(`el último foco se canceló a los ${talk.lastCancelMin} min`);
    talk.lastCancelMin = 0;
  }
  parts.push(`sesión: ${sessionMin()} min`);
  return parts.join('; ');
}

function localStorageGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function localStorageSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento */
  }
}

// A9: cada cambio de forma se anuncia a los lectores de pantalla
const anuncio = document.getElementById('ente-anuncio')!;
talk.onShape = (spec) => {
  anuncio.textContent = describeShape(spec);
  markActivity();
};
// A8: justo antes de hablar, te mira
talk.onSpeakStart = () => entity.lookAtUser(0.8);

talk.extras = {
  sfx,
  dance: (s) => ambient.dance(s),
  rps: () => games.rps(),
  context: contextLine,
};

// --- Vida propia (sin IA) ---
const life = new Life({
  entity,
  sfx,
  canAct: () => authenticated && !talk.busy && entity.mode === 'escuchando' && entity.userLevel === 0 && !ambient.on && !games.playing && !photo.open,
  canTransform: () => entity.shapeKind === 'orbe' && !panel.kind && !timer.running,
  transform: (e) => talk.shape(e ? { kind: 'emoji', emoji: e } : { kind: 'orbe' }),
  onGreet: () => {
    if (!talk.busy) subtitle.textContent = '¡ya estás aquí!';
  },
});

// --- Tocarlo ---
entity.onTouch = (ev) => {
  life.touch();
  const y01 = ev.y / Math.max(1, stage.clientHeight);
  switch (ev.type) {
    case 'tap': {
      const i = entity.objectAt(ev.x, ev.y);
      const spec = entity.shape.spec;
      if (i >= 0 && spec.kind === 'objetos') {
        // quitar un objeto tocándolo
        sfx.pop();
        const n = spec.cantidad - 1;
        void entity.transform(n > 0 ? { kind: 'objetos', emoji: spec.emoji, cantidad: n } : { kind: 'orbe' });
        subtitle.textContent = n > 0 ? `quedan ${n}` : 'ya no queda ninguno';
      } else sfx.tap(y01);
      break;
    }
    case 'doubletap':
      sfx.jump();
      break;
    case 'pet':
      sfx.purr();
      break;
    case 'longpress':
      sfx.tap(0.95);
      break;
    case 'pinch':
      sfx.tap(ev.scale && ev.scale > 1 ? 0.1 : 0.9);
      break;
  }
};
panel.onToggle = (_i, done, all) => {
  life.touch();
  if (!done) return sfx.tap(0.6);
  sfx.pop();
  if (all) {
    entity.beHappy(3);
    entity.jump(0.8);
    entity.flash(1);
    sfx.fanfare();
    subtitle.textContent = '¡lista terminada!';
  }
};

// --- Gestos con la mano (cámara) ---
let lastWaveSent = -Infinity;
let lastGestureNotice = -Infinity;
/** Aviso a Claude por un gesto: como mucho uno cada 8 s y nunca mientras habla. */
function gestureNotice(msg: string): boolean {
  const now = performance.now();
  if (talk.busy || entity.mode === 'hablando' || now - lastGestureNotice < 8000) return false;
  lastGestureNotice = now;
  talk.notify(msg, 'gesto');
  return true;
}
face.onGesture = (g: HandGesture) => {
  lastGesture = { name: g, at: performance.now() };
  if (games.playing || !authenticated) return; // en el juego, la mano es la jugada
  life.touch();
  const lastReply = talk.replies[talk.replies.length - 1];
  const asked = !!lastReply && /\?\s*$/.test(lastReply.text.trim()) && performance.now() - talk.lastIdleAt < 60_000;
  switch (g) {
    case 'Thumb_Up':
      entity.beHappy(2);
      entity.nod();
      sfx.chime();
      // si acababa de preguntarte algo, el pulgar es tu respuesta
      if (!(asked && gestureNotice('[Aviso automático] El usuario responde con el pulgar hacia arriba 👍 (sí / de acuerdo).'))) subtitle.textContent = '👍';
      break;
    case 'Thumb_Down':
      entity.setExpression('triste');
      setTimeout(() => entity.setExpression('neutral'), 2000);
      sfx.low();
      if (!(asked && gestureNotice('[Aviso automático] El usuario responde con el pulgar hacia abajo 👎 (no / no me gusta).'))) subtitle.textContent = '👎';
      break;
    case 'Open_Palm':
      // mano abierta: "para" (si está hablando, se calla)
      if (talk.busy) {
        talk.interrupt();
        speaker.stop();
        subtitle.textContent = '✋ vale, me callo';
      }
      break;
    case 'Victory':
      // ✌️ empieza un foco de 25 minutos (si no hay uno en marcha)
      if (!timer.running) {
        timer.start(25, 'Foco');
        entity.setTimerFraction(1);
        void talk.shape({ kind: 'reloj' });
        sfx.chime();
        subtitle.textContent = '✌️ foco de 25 minutos';
      }
      break;
    case 'Wave':
      entity.beHappy(2.5);
      entity.setExpression('guiño');
      entity.nod();
      sfx.chime();
      if (performance.now() - lastWaveSent > 5 * 60_000 && gestureNotice('[Aviso automático] El usuario te saluda con la mano 👋.')) {
        lastWaveSent = performance.now();
      } else subtitle.textContent = '👋';
      break;
    case 'ILoveYou':
      entity.beHappy(3);
      entity.flash(0.8);
      sfx.chime();
      if (entity.shapeKind === 'orbe' && !panel.kind) {
        void talk.shape({ kind: 'emoji', emoji: '💚' }).then(() =>
          setTimeout(() => {
            if (entity.shapeKind === 'emoji') void talk.shape({ kind: 'orbe' });
          }, 2500),
        );
      }
      break;
    default:
      break;
  }
};

timer.onTick = (f) => entity.setTimerFraction(f);
timer.onEnd = (info) => {
  entity.setExpression('sorprendido');
  setTimeout(() => entity.setExpression('neutral'), 2500);
  if (entity.shapeKind === 'reloj') void entity.transform({ kind: 'orbe' });
  const msg = `[Aviso automático] Ha terminado el temporizador de ${info.minutos} min${info.etiqueta ? ` ("${info.etiqueta}")` : ''}${info.plan ? `. Su plan si se atascaba era: "${info.plan}"` : ''}.`;
  subtitle.textContent = '⏱ Tiempo';
  // si está hablando, el aviso espera su turno (antes se perdía)
  if (authenticated) talk.notify(msg, 'temporizador');
};
// A1: pantalla encendida durante el foco y "modo mesa" (15 fps y más tenue) si nadie lo toca
timer.onRunning = (on) => keepAwake('foco', on);
let lastActivity = performance.now();
const markActivity = () => {
  lastActivity = performance.now();
  if (entity.power !== 'normal') entity.power = 'normal';
};
stage.addEventListener('pointerdown', markActivity);
setInterval(() => {
  const quiet = performance.now() - lastActivity > 45_000 && !talk.busy && entity.userLevel < 0.1 && !ambient.on && !games.playing;
  entity.power = timer.running && quiet ? 'mesa' : 'normal';
  face.setRate(entity.power === 'mesa' ? 500 : 125);
}, 1000);
// minutos de sesión (para sugerir un descanso tras más de dos horas); se reinicia tras 15 min sin actividad
let sessionStart = performance.now();
let sessionLast = performance.now();
function sessionMin() {
  const now = performance.now();
  if (now - sessionLast > 15 * 60_000) sessionStart = now;
  sessionLast = now;
  return Math.round((now - sessionStart) / 60_000);
}

// Estado expuesto para los tests (Playwright)
const api = {
  get authenticated() {
    return authenticated;
  },
  get mode() {
    return entity.mode;
  },
  get shape() {
    return entity.shapeKind;
  },
  get expression() {
    return entity.expression;
  },
  get replies() {
    return talk.replies;
  },
  get busy() {
    return talk.busy;
  },
  get acciones() {
    return talk.acciones;
  },
  get panel() {
    return { kind: panel.kind, items: panel.items };
  },
  get timer() {
    return { running: timer.running, remainingMs: timer.remainingMs, info: timer.info };
  },
  get stats() {
    return entity.stats;
  },
  get mood() {
    return { ...entity.mood };
  },
  get face() {
    return { on: face.on, visible: entity.faceVisible, ...face.stats };
  },
  get tilt() {
    return { ...entity.tiltState, motion: motion.active };
  },
  get subtitulo() {
    return subtitle.textContent ?? '';
  },
  get handsFree() {
    return handsFree;
  },
  get mic() {
    return mic;
  },
  get sfx() {
    return sfx.stats;
  },
  get life() {
    return life.stats;
  },
  get gestures() {
    return { ...face.stats, hand: face.hand };
  },
  get games() {
    return games.stats;
  },
  get ambient() {
    return { on: ambient.on, ...ambient.stats };
  },
  get photo() {
    return { open: photo.open, ...photo.stats };
  },
  get done() {
    return [...panel.done];
  },
  contextLine,
  loadSvg,
  get wake() {
    return { ...wakeStats, power: entity.power };
  },
  get latencias() {
    return talk.latencias;
  },
  get gaze() {
    return entity.gaze;
  },
  get anuncio() {
    return anuncio.textContent ?? '';
  },
  lifeCtl: life,
  gameCtl: games,
  ambientCtl: ambient,
  photoCtl: photo,
  get productCtl() {
    return product;
  },
  panelCtl: panel,
  galleryCtl: gallery,
  favsCtl: favs,
  watchCtl: watch,
  sheetCtl: sheet,
  avisosCtl: avisos,
  get recordatorios() {
    return { list: avisos.list.map((r) => ({ ...r })), pushActive: avisos.pushActive, ...avisos.stats };
  },
  get hoja() {
    return { visible: sheet.visible, kind: sheet.kind, titulo: sheet.titulo, texto: sheet.texto, ...sheet.stats };
  },
  get favoritos() {
    return favs.list.map((p) => ({ nombre: p.nombre, url: p.url, precio: p.precio }));
  },
  get vigilados() {
    return { list: watch.list.map((v) => ({ ...v })), ...watch.stats };
  },
  get galeria() {
    return { visible: gallery.visible, items: gallery.items, abierto: gallery.abierto, foto: gallery.fotoActual, ...gallery.stats };
  },
  sfxCtl: sfx,
  timerCtl: timer,
  talkCtl: talk,
  entity,
  faceTracker: face,
  forceMood,
  talk,
  speaker,
  focusTimer: timer,
  audio: getAudioContext,
};
declare global {
  interface Window {
    __ente: typeof api;
  }
}
window.__ente = api;

installAudioKeepAlive();
const audioAviso = document.getElementById('audio-aviso') as HTMLButtonElement;
onAudioBlocked(() => {
  audioAviso.hidden = false;
});
audioAviso.addEventListener('click', () => {
  unlockAudio();
  audioAviso.hidden = true;
  diag('audio-desbloqueo-manual', { estado: getAudioContext().state, cuerpo: 'ente' });
});

showPinScreen().then(() => {
  authenticated = true;
  // precios vigilados: se comprueban al entrar y cada media hora (en pruebas, solo a mano);
  // recordatorios: temporizadores y sincronización con el servidor (lo avisado con la app cerrada)
  if (!navigator.webdriver) setTimeout(() => watch.start(), 4000);
  setTimeout(() => avisos.start(), navigator.webdriver ? 0 : 1500);
  enableDiag();
  diag('inicio', { cuerpo: 'ente', ua: navigator.userAgent.slice(0, 160), audio: getAudioContext().state, sesionAudio: audioSessionType(), silencio: speaker.muted });
  talk.setMode('escuchando');
  entity.setExpression('alegre');
  setTimeout(() => entity.setExpression('neutral'), 1600);
  if (isDebug) mountDebug();
  restoreState();
  // la primera vez: qué es y por dónde empezar
  // (las pruebas automáticas no la ven salvo que la pidan con ?bienvenida)
  if (!isDebug && (!navigator.webdriver || new URLSearchParams(location.search).has('bienvenida'))) product.showWelcome();
});

// --- Producto: bienvenida, ajustes y aviso sin conexión ---
const product = new Product(stage, {
  send: (texto) => void sendMaybeWithPhoto(texto),
  avisos: {
    supported: () => avisos.supported,
    get: () => avisos.pushActive,
    set: async (on) => {
      if (!on) {
        await avisos.disablePush();
        return 'desactivados';
      }
      return avisos.enablePush();
    },
  },
  voz: {
    get: () => !speaker.muted,
    set: (on) => {
      speaker.setMuted(!on);
      sfx.muted = speaker.muted || sonidosOff;
      renderMute();
    },
  },
  sonidos: {
    get: () => !sonidosOff,
    set: (on) => {
      sonidosOff = !on;
      try {
        localStorage.setItem(SONIDOS_KEY, sonidosOff ? '1' : '0');
      } catch {
        /* sin almacenamiento */
      }
      sfx.muted = speaker.muted || sonidosOff;
      if (on) sfx.chime();
    },
  },
  borrar: async () => {
    talk.interrupt();
    await apiFetch('/api/chat/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cuerpo: 'ente' }) }).catch(() => undefined);
    timer.cancel();
    panel.clear();
    document.getElementById('tu')!.textContent = '';
    void entity.transform({ kind: 'orbe' });
  },
  say: (texto) => {
    subtitle.textContent = texto;
  },
});

/** Lo que había antes de que el sistema recargara la app: el foco en marcha o la lista. */
function restoreState() {
  const r = timer.restore();
  if (r === 'running') {
    entity.setTimerFraction(timer.remainingMs / Math.max(1, (timer.info?.minutos ?? 1) * 60_000));
    void entity.transform({ kind: 'reloj' }).then(() => talk.placeTimer());
    return;
  }
  if (r) {
    const { ended, agoMin } = r;
    talk.notify(
      `[Aviso automático] El temporizador de ${ended.minutos} min${ended.etiqueta ? ` ("${ended.etiqueta}")` : ''} terminó hace ${agoMin} min, mientras la app estaba cerrada o en segundo plano. Pregúntale en una frase cómo le fue.`,
      'temporizador',
    );
  }
  if (panel.restore()) void entity.transform({ kind: 'lista' });
}

// --- Silencio ---
const muteBtn = document.getElementById('silencio') as HTMLButtonElement;
const renderMute = () => {
  muteBtn.textContent = speaker.muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(speaker.muted));
  muteBtn.setAttribute('aria-label', speaker.muted ? 'Activar la voz' : 'Silenciar la voz');
};
renderMute();
muteBtn.addEventListener('click', () => {
  speaker.setMuted(!speaker.muted);
  sfx.muted = speaker.muted || sonidosOff;
  renderMute();
});

// --- Texto ---
const form = document.getElementById('controles') as HTMLFormElement;
const input = document.getElementById('texto') as HTMLInputElement;
const sendBtn = document.getElementById('enviar') as HTMLButtonElement;
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || talk.busy) return;
  input.value = '';
  void sendMaybeWithPhoto(text);
});

/** Si la frase pide mirar algo, adjunta una foto: la de la cámara frontal si está encendida o,
 *  si no, abre la cámara para que la hagas tú. */
async function sendMaybeWithPhoto(text: string) {
  life.touch();
  if (!WANTS_TO_SEE.test(text)) return talk.send(text);
  const front = face.on ? face.snapshot(1024) : null;
  const shot = front ? await photo.confirm({ data: front, w: 0, h: 0 }, text) : await photo.take(text);
  return talk.send(text, shot ? { imagen: shot.data } : {});
}

// --- 📷 Enséñame algo ---
const fotoBtn = document.getElementById('foto') as HTMLButtonElement;
fotoBtn.addEventListener('click', async () => {
  if (!authenticated || talk.busy) return;
  life.touch();
  const pregunta = input.value.trim() || '¿Qué es esto?';
  const shot = await photo.take(pregunta);
  if (!shot) return;
  input.value = '';
  void talk.send(pregunta, { imagen: shot.data });
});

// --- Micrófono: pulsar para hablar ---
const micBtn = document.getElementById('microfono') as HTMLButtonElement;
let pttNodTimer = 0;
const mic = new PushToTalk({
  button: micBtn,
  canStart: () => authenticated && !handsFree.enabled,
  onStart: () => {
    talk.interrupt();
    speaker.stop();
    talk.setMode('escuchando');
  },
  onState: (s) => {
    micBtn.classList.toggle('grabando', s === 'recording');
    micBtn.classList.toggle('transcribiendo', s === 'transcribing');
    clearTimeout(pttNodTimer);
    if (s === 'recording') {
      talk.setMode('escuchando');
      entity.userLevel = 0.35; // reacciona en cuanto pulsas
      subtitle.textContent = 'te escucho…';
      // mientras le hablas, asiente de vez en cuando (aquí no medimos tu volumen)
      const nodLoop = () => {
        entity.nod();
        pttNodTimer = window.setTimeout(nodLoop, 1500 + Math.random() * 1200);
      };
      pttNodTimer = window.setTimeout(nodLoop, 1100);
    } else {
      if (entity.userLevel > 0) entity.nod(); // "te he oído"
      entity.userLevel = 0;
      if (s === 'transcribing') {
        talk.setMode('pensando');
        subtitle.textContent = '…';
      }
    }
  },
  onText: (text) => void sendMaybeWithPhoto(text),
  onError: (message) => {
    talk.setMode('escuchando');
    subtitle.textContent = message;
  },
});

// --- Modo conversación (manos libres) ---
const talkBtn = document.getElementById('conversar') as HTMLButtonElement;
let prevLevel = 0;
const handsFree = new HandsFree({
  canListen: () => !talk.busy && performance.now() - talk.lastIdleAt > 500,
  isMusic: () => ambient.on,
  onState: (s) => {
    talkBtn.classList.toggle('activo', s !== 'apagado');
    keepAwake('conversacion', s !== 'apagado');
    talkBtn.setAttribute('aria-pressed', String(s !== 'apagado'));
    micBtn.classList.toggle('manos-libres', s !== 'apagado');
    if (s === 'escuchando' || s === 'oyendo') {
      talk.setMode('escuchando');
      if (!talk.busy) subtitle.textContent = s === 'oyendo' ? '…' : 'te escucho…';
    } else if (s === 'enviando') {
      talk.setMode('pensando');
    }
  },
  onLevel: (level) => {
    // un golpe seco (aplauso, portazo) mientras no hablas: se sobresalta
    if (level > 0.6 && prevLevel < 0.1 && !talk.busy) entity.startle();
    prevLevel = level;
    entity.userLevel = level;
    micBtn.style.setProperty('--nivel', level.toFixed(2));
  },
  onText: (text) => void sendMaybeWithPhoto(text),
  onError: (message) => {
    subtitle.textContent = message;
  },
  onAutoOff: (motivo) => {
    subtitle.textContent = motivo === 'oculta' ? 'modo conversación apagado al salir de la app' : 'modo conversación apagado: hace rato que no te oigo';
  },
});
talkBtn.addEventListener('click', async () => {
  if (!authenticated) return;
  if (handsFree.enabled) {
    handsFree.disable();
    subtitle.textContent = 'modo conversación apagado';
  } else {
    talk.interrupt();
    await handsFree.enable();
  }
});
micBtn.addEventListener('click', () => {
  if (handsFree.enabled) talk.interrupt();
});

// --- "Mírame": te sigue con la mirada (cámara frontal) ---
const faceBtn = faceBtnEl;
faceBtn.addEventListener('click', async () => {
  if (!authenticated) return;
  if (face.on) {
    face.stop();
    faceBtn.classList.remove('activo');
    faceBtn.setAttribute('aria-pressed', 'false');
    subtitle.textContent = 'cámara apagada';
    return;
  }
  faceBtn.classList.add('cargando');
  subtitle.textContent = 'enciendo la cámara…';
  const err = await face.start();
  faceBtn.classList.remove('cargando');
  faceBtn.classList.toggle('activo', face.on);
  faceBtn.setAttribute('aria-pressed', String(face.on));
  if (err) subtitle.textContent = err;
  else if (!localStorageGet('ente-camara-explicada')) {
    subtitle.textContent = 'te sigo con la mirada; la detección se hace en tu móvil y solo sale una foto si me la enseñas tú';
    localStorageSet('ente-camara-explicada', '1');
  } else subtitle.textContent = 'te veo: te sigo con la mirada';
});
document.addEventListener('visibilitychange', () => {
  // con la app en segundo plano no tiene sentido la cámara
  if (document.hidden && face.on) {
    face.stop();
    faceBtn.classList.remove('activo');
  }
});

talk.onBusyChange((busy) => {
  life.touch();
  markActivity();
  sendBtn.disabled = busy;
  form.classList.toggle('ocupado', busy);
});

// --- Panel de pruebas: /ente/debug ---
function mountDebug() {
  const box = document.createElement('div');
  box.id = 'ente-debug';
  const add = (label: string, fn: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', fn);
    box.append(b);
  };
  const shape = (s: ShapeSpec) => () => void talk.shape(s);
  add('ente', shape({ kind: 'orbe' }));
  for (const e of ['🐶', '🐱', '🚀', '🏠', '❤️', '🌍', '☕']) add(e, shape({ kind: 'emoji', emoji: e }));
  add('42', shape({ kind: 'texto', texto: '42' }));
  add('14:30', shape({ kind: 'texto', texto: '14:30' }));
  add('3×🍎', shape({ kind: 'objetos', emoji: '🍎', cantidad: 3 }));
  add('lista', () => {
    void talk.shape({ kind: 'lista' });
    panel.showList(['Llamar a Ana', 'Enviar la factura', 'Preparar la propuesta'], 'Hoy');
  });
  add('reloj 1 min', () => {
    timer.start(1, 'Prueba');
    void talk.shape({ kind: 'reloj' });
  });
  add('buscando', () => {
    panel.showSearch('tiempo en Madrid hoy');
    talk.setMode('trabajando');
    void talk.shape({ kind: 'buscando' });
    setTimeout(() => panel.showSources(['AEMET: predicción Madrid', 'El tiempo hoy en Madrid', 'Meteored Madrid']), 2500);
  });
  add('🛒 galería', () => {
    // fotos de prueba dibujadas aquí mismo (sin red): tres "productos" de colores
    const foto = (c: string, t: string) =>
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#eee"/><rect x="120" y="40" width="160" height="220" rx="14" fill="${c}"/><text x="200" y="285" font-size="22" text-anchor="middle" font-family="sans-serif">${t}</text></svg>`);
    void talk.shape({ kind: 'lista' });
    panel.clear();
    gallery.show(
      [
        { nombre: 'Caja Nogal Air con frontal de madera', precio: '149 €', disponibilidad: 'en stock', tienda: 'tienda-a.es', url: 'https://example.com/a', nota: 'la más bonita', fotos: [foto('#8b5a2b', '1'), foto('#6b4423', '2')], valoracion: { nota: 4.6, de: 5, opiniones: 212 } },
        { nombre: 'Torre Roble Mini ITX', precio: '119,90 €', disponibilidad: 'pocas unidades', tienda: 'tienda-b.com', url: 'https://example.com/b', fotos: [foto('#c19a6b', '1')] },
        { nombre: 'Chasis Haya Pro XL con cristal templado', precio: '', disponibilidad: 'agotado', tienda: 'fabricante.com', url: 'https://example.com/c', fotos: [foto('#a0522d', '1'), foto('#deb887', '2'), foto('#5c4033', '3')] },
      ],
      'Cajas con madera',
    );
  });
  add('🛒 ficha 3', () => gallery.open(3));
  add('📊 comparar', () => {
    void talk.shape({ kind: 'lista' });
    gallery.hide();
    sheet.showComparison({
      productos: [
        { numero: 1, nombre: 'Caja Nogal Air', precio: '149 €' },
        { numero: 2, nombre: 'Torre Roble Mini ITX', precio: '119,90 €' },
        { numero: 3, nombre: 'Chasis Haya Pro XL', precio: '—' },
      ],
      filas: [
        { caracteristica: 'Formato', valores: ['ATX', 'Mini-ITX', 'E-ATX'] },
        { caracteristica: 'Madera', valores: ['Nogal macizo', 'Roble chapado', 'Haya'] },
        { caracteristica: 'Cristal', valores: ['Lateral', 'No', 'Lateral y frontal'] },
        { caracteristica: 'Ventiladores', valores: ['3 incluidos', '1', '—'] },
      ],
      recomendada: 1,
    });
  });
  add('📝 email', () => {
    void talk.shape({ kind: 'lista' });
    gallery.hide();
    sheet.showDocument('Email a la tienda', 'Hola:\n\nMe interesa la caja Nogal Air con frontal de madera. ¿Podríais confirmarme si tenéis stock y el plazo de entrega a Madrid?\n\nGracias y un saludo,\nAna');
  });
  for (const m of ['escuchando', 'pensando', 'hablando', 'trabajando'] as const) add(m, () => talk.setMode(m));
  for (const x of ente.expresiones) add(x, () => entity.setExpression(x as EnteExpression));
  for (const c of Object.keys(ente.colores)) add(c, () => talk.setColor(c));
  const tilt = (g: number, b: number) => () => {
    entity.setOrientation(0, 0);
    setTimeout(() => entity.setOrientation(g, b), 30);
  };
  add('↶ inclinar', tilt(-25, 0));
  add('↷ inclinar', tilt(25, 0));
  add('⤒ inclinar', tilt(0, -25));
  add('sacudir', () => entity.shake());
  add('asentir', () => entity.nod());
  for (const m of ['mañana', 'dia', 'tarde', 'noche']) add(`🕒 ${m}`, () => forceMood(m));
  add('🕒 hora real', () => forceMood(null));
  add('🎨 dibujo', () => void talk.send('Dibújame un cohete con un dibujo de líneas'));
  add('saltar', () => entity.jump());
  add('bostezo', () => life.act('bostezo'));
  add('vuelta', () => life.act('vuelta'));
  add('jugar', () => life.act('jugar'));
  add('bailar 10 s', () => void ambient.dance(10));
  add('aplauso', () => entity.startle());
  add('adivina 🐙', () => void entity.reveal({ kind: 'emoji', emoji: '🐙' }, 12));
  add('ppt', () => void games.rps().then((a) => (subtitle.textContent = a.replace('[Aviso automático] ', ''))));
  for (const g of ['Thumb_Up', 'Thumb_Down', 'Open_Palm', 'Victory', 'Wave', 'ILoveYou'] as const) add(`✋ ${g}`, () => face.simulate(g));
  add('voz 0.8', () => {
    entity.mouthLevel = 0.8;
    setTimeout(() => (entity.mouthLevel = 0), 1500);
  });
  document.getElementById('bottom')!.prepend(box);
}

// PWA: la app abre sin conexión y se puede instalar (no en desarrollo ni en las pruebas automáticas)
if ('serviceWorker' in navigator && !import.meta.env.DEV && !navigator.webdriver) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js', { scope: '/ente' }).catch(() => undefined));
}
