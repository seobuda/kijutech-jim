// Cola ordenada de lo que hace el ente al responder: frases que dice y acciones de las
// herramientas, en el mismo orden en que llegan del stream.
export type TimelineItem =
  | { kind: 'say'; text: string }
  | { kind: 'action'; label: string; run: () => Promise<unknown> | unknown };

export class Timeline {
  private queue: TimelineItem[] = [];
  private running = false;
  private idleWaiters: (() => void)[] = [];

  constructor(private sayHandler: (text: string) => Promise<void>) {}

  push(item: TimelineItem) {
    this.queue.push(item);
    if (!this.running) void this.loop();
  }

  get busy() {
    return this.running || this.queue.length > 0;
  }

  /** Resuelve cuando la cola se vacía. */
  idle(): Promise<void> {
    if (!this.busy) return Promise.resolve();
    return new Promise((r) => this.idleWaiters.push(r));
  }

  clear() {
    this.queue = [];
  }

  private async loop() {
    this.running = true;
    while (this.queue.length) {
      const item = this.queue.shift()!;
      try {
        if (item.kind === 'say') await this.sayHandler(item.text);
        else await item.run();
      } catch (err) {
        console.warn('Acción fallida', item, err);
      }
    }
    this.running = false;
    const w = this.idleWaiters;
    this.idleWaiters = [];
    w.forEach((r) => r());
  }
}

/** Trocea texto en streaming en frases completas. */
export class SentenceSplitter {
  private buf = '';

  /** Añade texto y devuelve las frases completas que haya. */
  push(text: string): string[] {
    this.buf += text;
    const out: string[] = [];
    // fin de frase: . ! ? … (seguidos de espacio) o salto de línea
    // (un punto seguido de otro carácter, como en "3.5", no corta la frase)
    const re = /(?:[^.!?…\n]|[.!?…]+(?=[^\s.!?…]))*(?:[.!?…]+(?=\s)|\n)/y;
    let m: RegExpExecArray | null;
    let last = 0;
    re.lastIndex = 0;
    while ((m = re.exec(this.buf))) {
      if (!m[0]) break;
      const s = m[0].trim();
      if (s) out.push(s);
      last = re.lastIndex;
    }
    this.buf = this.buf.slice(last);
    return out;
  }

  /** Devuelve lo que quede pendiente. */
  flush(): string[] {
    const s = this.buf.trim();
    this.buf = '';
    return s ? [s] : [];
  }
}
