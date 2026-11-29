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
    input.hidden = hasSession;
    help.textContent = 'Escribe el PIN para entrar';
    btn.textContent = 'Entrar';
    if (hasSession) {
      help.textContent = 'Toca para empezar';
      btn.textContent = 'Empezar';
    }
    screen.hidden = false;
    if (!hasSession) input.focus();

    // se puede volver a mostrar (sesión caducada): cada vez con su propio oyente, que se quita al entrar
    const done = () => {
      form.removeEventListener('submit', onSubmit);
      screen.hidden = true;
      resolve();
    };
    const onSubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      unlockAudio(); // dentro del gesto del usuario
      error.textContent = '';
      if (hasSession) return done();
      btn.disabled = true;
      try {
        const r = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ pin: input.value }),
        });
        if (r.ok) {
          input.value = '';
          done();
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
    };
    form.addEventListener('submit', onSubmit);
  });
}
