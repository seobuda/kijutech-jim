// "Mírame": con la cámara frontal el ente sigue tu cara con los ojos.
// La detección (MediaPipe, modelo BlazeFace) se hace en el propio móvil: ninguna imagen sale de él.
// Se carga solo al activarlo (unos 15 MB la primera vez) y analiza ~8 imágenes por segundo.
import { diag } from '../diag';
import type { Entity } from './entity';

type Detector = { detectForVideo(v: HTMLVideoElement, ts: number): { detections: { boundingBox?: { originX: number; originY: number; width: number; height: number } }[] }; close(): void };
type Recognizer = {
  recognizeForVideo(v: HTMLVideoElement, ts: number): { gestures: { categoryName: string; score: number }[][]; landmarks: { x: number; y: number }[][] };
};

/** Gestos que entiende: los de MediaPipe más "Wave" (saludar moviendo la mano abierta). */
export type HandGesture = 'Thumb_Up' | 'Thumb_Down' | 'Open_Palm' | 'Closed_Fist' | 'Victory' | 'Pointing_Up' | 'ILoveYou' | 'Wave';

export class FaceTracker {
  on = false;
  readonly stats = { frames: 0, faces: 0, lastX: 0, lastY: 0, handFrames: 0, gestures: 0, lastGesture: '', handsReady: false };
  /** Se llama con un gesto estable (sostenido ~0,5 s), como mucho uno cada 2,5 s del mismo tipo. */
  onGesture: (g: HandGesture) => void = () => {};
  /** Último gesto visto (aunque no sea estable) y cuándo: para los juegos. */
  hand: { name: string; at: number } = { name: '', at: 0 };
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private detector: Detector | null = null;
  private recognizer: Recognizer | null = null;
  private loadingHands = false;
  private timer = 0;
  private tick = 0;
  private streak = { name: '', n: 0 };
  private lastEmit: Record<string, number> = {};
  private wrist: { x: number; t: number }[] = [];

  constructor(private entity: Entity) {}

  /** El último fotograma de la cámara frontal como JPEG (para enseñárselo a Claude), o null. */
  snapshot(max = 768): string | null {
    const v = this.video;
    if (!v || v.readyState < 2 || !v.videoWidth) return null;
    const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }

  /** Carga el reconocedor de gestos (unos 8 MB) en segundo plano. */
  private async loadHands() {
    if (this.recognizer || this.loadingHands) return;
    this.loadingHands = true;
    try {
      const { GestureRecognizer, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks('/mediapipe');
      const opts = (delegate: 'GPU' | 'CPU') => ({
        baseOptions: { modelAssetPath: '/models/gesture_recognizer.task', delegate },
        runningMode: 'VIDEO' as const,
        numHands: 1,
        minHandDetectionConfidence: 0.6,
      });
      this.recognizer = (await GestureRecognizer.createFromOptions(files, opts('GPU')).catch(() =>
        GestureRecognizer.createFromOptions(files, opts('CPU')),
      )) as unknown as Recognizer;
      this.stats.handsReady = true;
    } catch (err) {
      diag('gestos-error', { msg: String((err as Error)?.message ?? err).slice(0, 160) });
    } finally {
      this.loadingHands = false;
    }
  }

  /** Espera a que el reconocedor de gestos esté listo (como mucho `ms`). */
  async handsReady(ms = 10000): Promise<boolean> {
    const t0 = performance.now();
    while (!this.recognizer && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 200));
    return !!this.recognizer;
  }

  /** Para las pruebas y el panel /debug: como si la cámara viera ese gesto. */
  simulate(name: HandGesture) {
    this.hand = { name, at: performance.now() };
    this.emit(name);
  }

  private emit(name: HandGesture) {
    const now = performance.now();
    if (now - (this.lastEmit[name] ?? -Infinity) < 2500) return;
    this.lastEmit[name] = now;
    this.stats.gestures++;
    this.stats.lastGesture = name;
    this.onGesture(name);
  }

  private detectHands(v: HTMLVideoElement) {
    if (!this.recognizer) return;
    let res;
    try {
      res = this.recognizer.recognizeForVideo(v, performance.now());
    } catch {
      return;
    }
    this.stats.handFrames++;
    const now = performance.now();
    const top = res.gestures[0]?.[0];
    const wrist = res.landmarks[0]?.[0];
    if (wrist) {
      this.wrist.push({ x: wrist.x, t: now });
      this.wrist = this.wrist.filter((w) => now - w.t < 1400);
    } else this.wrist = [];
    const name = top && top.score > 0.6 && top.categoryName !== 'None' ? top.categoryName : '';
    if (name) this.hand = { name, at: now };
    // saludo: mano abierta que va y viene (al menos 3 cambios de sentido amplios)
    if (name === 'Open_Palm' && this.wrist.length >= 5) {
      let turns = 0;
      let dir = 0;
      let anchor = this.wrist[0].x;
      for (const w of this.wrist) {
        const dx = w.x - anchor;
        if (Math.abs(dx) > 0.035) {
          const d = Math.sign(dx);
          if (dir && d !== dir) turns++;
          dir = d;
          anchor = w.x;
        }
      }
      if (turns >= 2) {
        this.wrist = [];
        this.streak = { name: '', n: 0 };
        return this.emit('Wave');
      }
    }
    if (name === this.streak.name) this.streak.n++;
    else this.streak = { name, n: 1 };
    // estable: 2 lecturas seguidas (~0,5 s); la mano abierta, 3 (para no confundirla con saludar)
    if (name && this.streak.n === (name === 'Open_Palm' ? 3 : 2)) this.emit(name as HandGesture);
  }

  async start(): Promise<string | null> {
    if (this.on) return null;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
    } catch (err) {
      const name = (err as DOMException)?.name;
      diag('camara-error', { name });
      return name === 'NotAllowedError' ? 'Necesito permiso para usar la cámara' : 'No puedo usar la cámara';
    }
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.srcObject = this.stream;
    await v.play().catch(() => undefined);
    this.video = v;
    try {
      if (!this.detector) {
        const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks('/mediapipe');
        const opts = (delegate: 'GPU' | 'CPU') => ({
          baseOptions: { modelAssetPath: '/models/blaze_face_short_range.tflite', delegate },
          runningMode: 'VIDEO' as const,
          minDetectionConfidence: 0.6,
        });
        this.detector = (await FaceDetector.createFromOptions(files, opts('GPU')).catch(() => FaceDetector.createFromOptions(files, opts('CPU')))) as unknown as Detector;
      }
    } catch (err) {
      diag('camara-modelo-error', { msg: String((err as Error)?.message ?? err).slice(0, 160) });
      this.stop();
      return 'No he podido cargar el detector de caras';
    }
    this.on = true;
    this.entity.cameraOn = true;
    diag('camara', { on: true });
    this.timer = window.setInterval(() => this.detect(), this.rate);
    void this.loadHands();
    return null;
  }

  private rate = 125;

  /** Cada cuántos ms analiza (en modo mesa, menos: ahorra batería). */
  setRate(ms: number) {
    if (ms === this.rate) return;
    this.rate = ms;
    if (this.on) {
      clearInterval(this.timer);
      this.timer = window.setInterval(() => this.detect(), ms);
    }
  }

  stop() {
    clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
    this.video = null;
    this.on = false;
    this.entity.cameraOn = false;
  }

  private detect() {
    const v = this.video;
    if (!v || !this.detector || v.readyState < 2 || document.hidden) return;
    // cara y manos por turnos (~4 análisis por segundo cada una)
    if (++this.tick % 2 === 0 && this.recognizer) return this.detectHands(v);
    let res;
    try {
      res = this.detector.detectForVideo(v, performance.now());
    } catch {
      return;
    }
    this.stats.frames++;
    const box = res.detections[0]?.boundingBox;
    if (!box || !v.videoWidth) return;
    this.stats.faces++;
    // centro de la cara en -1..1; en espejo (la cámara frontal te ve al revés)
    const fx = (box.originX + box.width / 2) / v.videoWidth;
    const fy = (box.originY + box.height / 2) / v.videoHeight;
    const x = -(fx - 0.5) * 2.4;
    const y = (fy - 0.45) * 2.2;
    this.stats.lastX = x;
    this.stats.lastY = y;
    this.entity.setFace(x, y);
  }
}
