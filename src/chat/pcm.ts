/** PCM de 16 bits a 24 kHz → muestras al ritmo del altavoz, sin cortes entre trozos (así no hay chasquidos). */
export function conversor(rate: number) {
  const paso = 24000 / rate;
  let resto = new Uint8Array(0); // un trozo puede partir una muestra por la mitad
  let previa = 0;
  let pos = 1; // posición dentro de [previa, ...entrada]
  return (b: Uint8Array): Float32Array => {
    const todo = new Uint8Array(resto.length + b.length);
    todo.set(resto);
    todo.set(b, resto.length);
    const n = todo.length >> 1;
    resto = todo.slice(n * 2);
    if (!n) return new Float32Array(0);
    const v = new DataView(todo.buffer);
    const en = (i: number) => (i === 0 ? previa : v.getInt16((i - 1) * 2, true) / 32768);
    const sale = new Float32Array(Math.max(0, Math.ceil((n - pos) / paso)));
    let k = 0;
    for (; pos < n && k < sale.length; k++, pos += paso) {
      const i = Math.floor(pos);
      sale[k] = en(i) + (en(i + 1) - en(i)) * (pos - i);
    }
    pos -= n;
    previa = en(n);
    return sale.subarray(0, k);
  };
}
