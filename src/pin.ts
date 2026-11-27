// Pantalla de PIN. Si ya hay sesión, muestra solo "Empezar" (hace falta un toque igualmente
// para desbloquear el audio en iOS).
import { unlockAudio } from './audio';

export function showPinScreen(): Promise<void> {
  const screen = document.getElementById('pin-screen')!;
  const form = document.getElementById('pin-form') as HTMLFormElement;
  const input = document.getElementById('pin-input') as HTMLInputElement;
  const btn = document.getElementById('pin-btn') as HTMLButtonElement;
  const help = document.getElementById('pin-help')!;
  const error = document.getElementById('pin-error')!;

  return new Promise(async (resolve) => {
    let hasSession = false;
    try {
      const r = await fetch('/api/session', { credentials: 'same-origin' });
      hasSession = r.ok && (await r.json()).ok === true;
    } catch {
      /* sin conexión: pedimos PIN */
    }
    if (hasSession) {
      input.hidden = true;
      help.textContent = 'Toca para empezar';
      btn.textContent = 'Empezar';
    }
    screen.hidden = false;
    if (!hasSession) input.focus();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      unlockAudio(); // dentro del gesto del usuario
      error.textContent = '';
      if (hasSession) {
        screen.hidden = true;
        return resolve();
      }
      btn.disabled = true;
      try {
        const r = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ pin: input.value }),
        });
        if (r.ok) {
          screen.hidden = true;
          input.value = '';
          resolve();
        } else {
          const data = await r.json().catch(() => ({}));
          error.textContent = data.error || 'PIN incorrecto';
          input.select();
        }
      } catch {
        error.textContent = 'No hay conexión con el servidor';
      } finally {
        btn.disabled = false;
      }
    });
  });
}
