import './style.css';
import { createStage } from './stage';
import { Animator } from './character/animator';
import { MarkController } from './controller';
import { showPinScreen } from './pin';
import { mountDebugPanel } from './debug';
import { Conversation, SubtitleSpeaker } from './chat/conversation';

const stage = createStage(document.getElementById('stage')!);
const animator = new Animator(stage.rig, stage.svg);
const ctrl = new MarkController(stage, animator);
animator.start();

const conversation = new Conversation(ctrl, new SubtitleSpeaker());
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

// --- Campo de texto ---
const form = document.getElementById('controles') as HTMLFormElement;
const input = document.getElementById('texto') as HTMLInputElement;
const sendBtn = document.getElementById('enviar') as HTMLButtonElement;
conversation.onBusyChange((busy) => {
  sendBtn.disabled = busy;
  form.classList.toggle('ocupado', busy);
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || conversation.busy) return;
  input.value = '';
  void conversation.send(text);
});
