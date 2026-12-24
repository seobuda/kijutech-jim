import { onSessionExpired } from './chat/session';
import './style.css';
import { diag, enableDiag } from './diag';
import { audioSessionType, getAudioContext, installAudioKeepAlive, onAudioBlocked, unlockAudio } from './audio';
import { createStage } from './stage';
import { Animator } from './character/animator';
import { MarkController } from './controller';
import { Behavior } from './character/behavior';
import { renderMonitor } from './scene/scenes';
import { showPinScreen } from './pin';
import { mountDebugPanel } from './debug';
import { Conversation } from './chat/conversation';
import { VoiceSpeaker } from './chat/voice';
import { PushToTalk } from './chat/mic';
import { HandsFree } from './chat/handsfree';

const stage = createStage(document.getElementById('stage')!);
const animator = new Animator(stage.rig, stage.svg);
const ctrl = new MarkController(stage, animator);
const behavior = new Behavior(animator);
animator.start();

const speaker = new VoiceSpeaker(animator);
onSessionExpired(() => showPinScreen());
const conversation = new Conversation(ctrl, speaker, behavior);
let authenticated = false;
const isDebug = location.pathname.replace(/\/+$/, '') === '/mark/debug';

// Estado expuesto para los tests (Playwright)
const api = {
  get state() {
    return ctrl.state;
  },
  get authenticated() {
    return authenticated;
  },
  get scene() {
    return ctrl.scene;
  },
  get expression() {
    return ctrl.expression;
  },
  get gesture() {
    return animator.gestureName;
  },
  get objects() {
    return ctrl.objects.list;
  },
  get cartel() {
    return ctrl.cartel.text;
  },
  get acciones() {
    return ctrl.acciones;
  },
  get pose() {
    return animator.renderedPose;
  },
  get blinkCount() {
    return animator.blinkCount;
  },
  get frames() {
    return animator.frames;
  },
  get replies() {
    return conversation.replies;
  },
  get busy() {
    return conversation.busy;
  },
  get subtitulo() {
    return document.getElementById('subtitulo')!.textContent ?? '';
  },
  conversation,
  speaker,
  behavior,
  monitor: renderMonitor,
  audio: getAudioContext,
  get mic() {
    return mic;
  },
  get handsFree() {
    return handsFree;
  },
  animator,
  ctrl,
};
declare global {
  interface Window {
    __mark: typeof api;
  }
}
window.__mark = api;

installAudioKeepAlive();
const audioAviso = document.getElementById('audio-aviso') as HTMLButtonElement;
onAudioBlocked(() => {
  audioAviso.hidden = false;
});
audioAviso.addEventListener('click', () => {
  unlockAudio();
  audioAviso.hidden = true;
  diag('audio-desbloqueo-manual', { estado: getAudioContext().state });
});

showPinScreen().then(() => {
  authenticated = true;
  enableDiag();
  diag('inicio', {
    ua: navigator.userAgent.slice(0, 160),
    audio: getAudioContext().state,
    sesionAudio: audioSessionType(),
    silencio: speaker.muted,
    grabacion: typeof MediaRecorder !== 'undefined' ? MediaRecorder.isTypeSupported?.('audio/mp4') : 'no',
  });
  ctrl.showStateLabel = true;
  ctrl.setState('escuchando');
  if (isDebug) mountDebugPanel(ctrl);
});

// --- Botón de silencio ---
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

// --- Campo de texto ---
const form = document.getElementById('controles') as HTMLFormElement;
const input = document.getElementById('texto') as HTMLInputElement;
const sendBtn = document.getElementById('enviar') as HTMLButtonElement;
// --- Micrófono: pulsar para hablar ---
const micBtn = document.getElementById('microfono') as HTMLButtonElement;
const subtitle = document.getElementById('subtitulo')!;
const mic = new PushToTalk({
  button: micBtn,
  canStart: () => authenticated && !handsFree.enabled,
  onStart: () => {
    // pulsar mientras Mark habla le interrumpe: quieres decir algo
    conversation.interrupt();
    speaker.stop();
    behavior.setMode('escuchando');
  },
  onState: (s) => {
    micBtn.classList.toggle('grabando', s === 'recording');
    micBtn.classList.toggle('transcribiendo', s === 'transcribing');
    micBtn.setAttribute('aria-label', s === 'recording' ? 'Suelta para enviar' : 'Mantén pulsado para hablar');
    document.body.dataset.microfono = s;
    if (s === 'recording') {
      ctrl.setState('escuchando');
      subtitle.textContent = '🎙️ Te escucho…';
    } else if (s === 'transcribing') {
      ctrl.setState('pensando');
      subtitle.textContent = '…';
    }
  },
  onText: (text) => void conversation.send(text),
  onError: (message) => {
    ctrl.setState('escuchando');
    subtitle.textContent = message;
  },
});

// --- Modo conversación (manos libres) ---
const talkBtn = document.getElementById('conversar') as HTMLButtonElement;
const HF_LABEL: Record<string, string> = {
  escuchando: '🎧 Te escucho…',
  oyendo: '🎙️ …',
  enviando: '…',
};
const handsFree = new HandsFree({
  // escucha solo cuando Mark ha terminado (y medio segundo después, para no oír su última palabra)
  canListen: () => !conversation.busy && performance.now() - conversation.lastIdleAt > 500,
  onState: (s) => {
    document.body.dataset.conversacion = s;
    talkBtn.classList.toggle('activo', s !== 'apagado');
    talkBtn.setAttribute('aria-pressed', String(s !== 'apagado'));
    micBtn.classList.toggle('manos-libres', s !== 'apagado');
    if (s === 'escuchando' || s === 'oyendo') {
      behavior.setMode('escuchando');
      ctrl.setState('escuchando');
      if (!conversation.busy) subtitle.textContent = HF_LABEL[s];
    } else if (s === 'enviando') {
      behavior.setMode('pensando');
      ctrl.setState('pensando');
      subtitle.textContent = HF_LABEL[s];
    }
  },
  onLevel: (level) => {
    behavior.userLevel = level;
    micBtn.style.setProperty('--nivel', level.toFixed(2));
  },
  onText: (text) => void conversation.send(text),
  onError: (message) => {
    subtitle.textContent = message;
  },
});
talkBtn.addEventListener('click', async () => {
  if (!authenticated) return;
  if (handsFree.enabled) {
    handsFree.disable();
    subtitle.textContent = 'Modo conversación apagado';
  } else {
    conversation.interrupt();
    await handsFree.enable();
  }
});
// en modo conversación, tocar el micrófono interrumpe a Mark para hablarle
micBtn.addEventListener('click', () => {
  if (handsFree.enabled) conversation.interrupt();
});

conversation.onBusyChange((busy) => {
  sendBtn.disabled = busy;
  micBtn.setAttribute('aria-label', busy ? 'Interrumpir a Mark' : 'Mantén pulsado para hablar');
  form.classList.toggle('ocupado', busy);
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || conversation.busy) return;
  input.value = '';
  void conversation.send(text);
});
