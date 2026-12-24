import { test, expect } from '@playwright/test';
import { esLiteral, wav } from '../server/voz-realtime.js';

test.describe('Hito 17: voz nueva', () => {
  test('detecta si la voz no ha leído el texto tal cual', () => {
    expect(esLiteral('¿Qué hora es en Tokio?', '¿Qué hora es en Tokio?')).toBe(true);
    expect(esLiteral('Sale a las 7:45.', 'Sale a las siete cuarenta y cinco.')).toBe(true);
    // contesta en vez de leer, o añade cosas
    expect(esLiteral('¿Qué hora es en Tokio?', 'Ahora mismo son las nueve de la noche en Japón.')).toBe(false);
    expect(esLiteral('Vale.', 'Vale, perfecto, aquí me tienes para lo que necesites, dime en qué te puedo ayudar hoy.')).toBe(false);
    expect(esLiteral('Hola, soy el ente.', '')).toBe(false);
  });

  test('el WAV lleva una cabecera correcta', () => {
    const w = wav(Buffer.alloc(4800));
    expect(w.subarray(0, 4).toString()).toBe('RIFF');
    expect(w.readUInt32LE(24)).toBe(24000);
    expect(w.readUInt32LE(40)).toBe(4800);
  });
});
