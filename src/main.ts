import './style.css';
import { createStage } from './stage';
import { Animator } from './character/animator';
import { MarkController } from './controller';
import { showPinScreen } from './pin';
import { mountDebugPanel } from './debug';
import { Conversation } from './chat/conversation';
import { VoiceSpeaker } from './chat/voice';
import { PushToTalk } from './chat/mic';

const stage = createStage(document.getElementById('stage')!);
const animator = new Animator(stage.rig, stage.svg);
const ctrl = new MarkController(stage, animator);
animator.start();

const speaker = new VoiceSpeaker(animator);
const conversation = new Conversation(ctrl, speaker);
let authenticated = false;
const isDebug = location.pathname.replace(/\/+$/, '') === '/debug';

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
  get mic() {
    return mic;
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

showPinScreen().then(() => {
  authenticated = true;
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
  canStart: () => authenticated && !conversation.busy,
  onStart: () => {
    speaker.stop();
    ctrl.setExpresion('neutral');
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

conversation.onBusyChange((busy) => {
  sendBtn.disabled = busy;
  micBtn.disabled = busy;
  form.classList.toggle('ocupado', busy);
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || conversation.busy) return;
  input.value = '';
  void conversation.send(text);
});
