// "Mírame": con la cámara frontal el ente sigue tu cara con los ojos.
// La detección (MediaPipe, modelo BlazeFace) se hace en el propio móvil: ninguna imagen sale de él.
// Se carga solo al activarlo (unos 15 MB la primera vez) y analiza ~8 imágenes por segundo.
import { diag } from '../diag';
import type { Entity } from './entity';

type Detector = { detectForVideo(v: HTMLVideoElement, ts: number): { detections: { boundingBox?: { originX: number; originY: number; width: number; height: number } }[] }; close(): void };

export class FaceTracker {
  on = false;
  readonly stats = { frames: 0, faces: 0, lastX: 0, lastY: 0 };
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private detector: Detector | null = null;
  private timer = 0;

  constructor(private entity: Entity) {}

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
    this.timer = window.setInterval(() => this.detect(), 125);
    return null;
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
