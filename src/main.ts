import './style.css';
import { createStage } from './stage';
import { Animator } from './character/animator';
import { showPinScreen } from './pin';

export type MarkState = 'escuchando' | 'pensando' | 'hablando' | 'trabajando';

const STATE_LABEL: Record<MarkState, string> = {
  escuchando: '👂 Escuchando',
  pensando: '💭 Pensando…',
  hablando: '💬 Hablando',
  trabajando: '💻 Trabajando',
};

const stage = createStage(document.getElementById('stage')!);
const animator = new Animator(stage.rig, stage.svg);
animator.start();

const estadoEl = document.getElementById('estado')!;
let state: MarkState = 'escuchando';
let authenticated = false;

function setState(s: MarkState) {
  state = s;
  estadoEl.textContent = authenticated ? STATE_LABEL[s] : '';
}

// Estado expuesto para los tests (Playwright)
const api = {
  get state() {
    return state;
  },
  get authenticated() {
    return authenticated;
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
  animator,
  setState,
};
declare global {
  interface Window {
    __mark: typeof api;
  }
}
window.__mark = api;

showPinScreen().then(() => {
  authenticated = true;
  setState('escuchando');
});
