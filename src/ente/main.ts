// Página /ente: el cuerpo de código con el mismo cerebro (Claude) y la misma voz que Mark.
import '../style.css';
import './ente.css';
import ente from '../../shared/ente.json';
import { diag, enableDiag } from '../diag';
import { audioSessionType, getAudioContext, installAudioKeepAlive, onAudioBlocked, unlockAudio } from '../audio';
import { showPinScreen } from '../pin';
import { VoiceSpeaker } from '../chat/voice';
import { PushToTalk } from '../chat/mic';
import { HandsFree } from '../chat/handsfree';
import { Entity, type EnteExpression } from './entity';
import { Panel } from './panel';
import { FocusTimer } from './timer';
import { EnteTalk } from './talk';
import { setupMotion } from './motion';
import { setupMood } from './mood';
import { FaceTracker } from './face';
import type { ShapeSpec } from './shapes';

const stage = document.getElementById('stage')!;
const entity = new Entity(stage);
entity.start();
const panel = new Panel(document.getElementById('ente-panel')!);
const timer = new FocusTimer(document.getElementById('ente-reloj')!);
const speaker = new VoiceSpeaker(entity);
const talk = new EnteTalk(entity, speaker, panel, timer);
const subtitle = document.getElementById('subtitulo')!;
// giroscopio: el permiso de iOS se pide en el toque de "Entrar" (o en el primer toque si falló)
const motion = setupMotion(entity);
document.getElementById('pin-btn')!.addEventListener('click', () => motion.request(), true);
stage.addEventListener('pointerdown', () => motion.request());
const forceMood = setupMood(entity);
const face = new FaceTracker(entity);
let authenticated = false;
const isDebug = /\/debug\/?$/.test(location.pathname);

timer.onTick = (f) => entity.setTimerFraction(f);
timer.onEnd = (info) => {
  entity.setExpression('sorprendido');
  setTimeout(() => entity.setExpression('neutral'), 2500);
  if (entity.shapeKind === 'reloj') void entity.transform({ kind: 'orbe' });
  const msg = `[Aviso automático] Ha terminado el temporizador de ${info.minutos} min${info.etiqueta ? ` ("${info.etiqueta}")` : ''}.`;
  if (authenticated && !talk.busy) void talk.send(msg, { hidden: true });
  else subtitle.textContent = '⏱ Tiempo';
};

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
  enableDiag();
  diag('inicio', { cuerpo: 'ente', ua: navigator.userAgent.slice(0, 160), audio: getAudioContext().state, sesionAudio: audioSessionType(), silencio: speaker.muted });
  talk.setMode('escuchando');
  entity.setExpression('alegre');
  setTimeout(() => entity.setExpression('neutral'), 1600);
  if (isDebug) mountDebug();
});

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
  void talk.send(text);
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
  onText: (text) => void talk.send(text),
  onError: (message) => {
    talk.setMode('escuchando');
    subtitle.textContent = message;
  },
});

// --- Modo conversación (manos libres) ---
const talkBtn = document.getElementById('conversar') as HTMLButtonElement;
const handsFree = new HandsFree({
  canListen: () => !talk.busy && performance.now() - talk.lastIdleAt > 500,
  onState: (s) => {
    talkBtn.classList.toggle('activo', s !== 'apagado');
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
    entity.userLevel = level;
    micBtn.style.setProperty('--nivel', level.toFixed(2));
  },
  onText: (text) => void talk.send(text),
  onError: (message) => {
    subtitle.textContent = message;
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
const faceBtn = document.getElementById('mirame') as HTMLButtonElement;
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
  subtitle.textContent = err ?? 'te veo: te sigo con la mirada';
});
document.addEventListener('visibilitychange', () => {
  // con la app en segundo plano no tiene sentido la cámara
  if (document.hidden && face.on) {
    face.stop();
    faceBtn.classList.remove('activo');
  }
});

talk.onBusyChange((busy) => {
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
  add('voz 0.8', () => {
    entity.mouthLevel = 0.8;
    setTimeout(() => (entity.mouthLevel = 0), 1500);
  });
  document.getElementById('bottom')!.prepend(box);
}
