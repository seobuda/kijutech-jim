import './style.css';
import { createStage } from './stage';
import { Animator } from './character/animator';
import { MarkController } from './controller';
import { showPinScreen } from './pin';
import { mountDebugPanel } from './debug';

const stage = createStage(document.getElementById('stage')!);
const animator = new Animator(stage.rig, stage.svg);
const ctrl = new MarkController(stage, animator);
animator.start();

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
