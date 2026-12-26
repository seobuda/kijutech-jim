// Saca el audio del micrófono en trozos de 40 ms (PCM 16 bits, mono, 24 kHz). Lo carga src/chat/oido.ts.
const TROZO = 960;
class Oido extends AudioWorkletProcessor {
  constructor() {
    super();
    this.paso = sampleRate / 24000;
    this.pos = 0;
    this.suma = 0;
    this.n = 0;
    this.ultimo = 0;
    this.sale = new Int16Array(TROZO);
    this.i = 0;
  }
  process(entradas) {
    const x = entradas[0]?.[0];
    if (!x) return true;
    for (let k = 0; k < x.length; k++) {
      this.suma += x[k];
      this.n++;
      this.pos++;
      // media de las muestras que caen en cada muestra de salida (y repetir, si el micrófono va más lento)
      while (this.pos >= this.paso) {
        this.pos -= this.paso;
        if (this.n) this.ultimo = this.suma / this.n;
        this.suma = this.n = 0;
        this.sale[this.i++] = Math.max(-1, Math.min(1, this.ultimo)) * 32767;
        if (this.i === TROZO) {
          this.port.postMessage(this.sale.buffer, [this.sale.buffer]);
          this.sale = new Int16Array(TROZO);
          this.i = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('oido', Oido);
