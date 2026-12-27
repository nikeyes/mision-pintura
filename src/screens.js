export const element = (id) => document.getElementById(id);

let albumScroll = 0;

/** Every screen starts at its top, but coming back from a monster the album is where it was. */
export function showScreen(name) {
  const menus = element('menus');
  const before = document.body.dataset.screen;
  if (before === 'album') albumScroll = menus.scrollTop;
  document.body.dataset.screen = name;
  for (const section of document.querySelectorAll('[data-for]')) section.hidden = section.dataset.for !== name;
  if (name !== before) menus.scrollTop = name === 'album' && before === 'monster' ? albumScroll : 0;
}

/** Shows the parts of the page that belong to one game only: 'monsters' or 'duel'. */
export function showGame(mode) {
  document.body.dataset.mode = mode;
  element('defeated-title').textContent = mode === 'duel' ? 'Eliminados' : 'Vencidos';
}

export function showError(error) {
  console.error(error);
  element('error').textContent = describeError(error);
  element('error').scrollIntoView({ block: 'center' });
}

export function clearError() {
  element('error').textContent = '';
}

/** Runs a slow action while its button shows that it is working. */
export async function whileBusy(button, action) {
  const label = button.textContent;
  clearError();
  button.disabled = true;
  button.textContent = 'Preparando…';
  try {
    await action();
  } catch (error) {
    showError(error);
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

function describeError(error) {
  if (error.name === 'NotAllowedError') return 'Permite el acceso a la cámara en el navegador para jugar.';
  if (error.name === 'NotFoundError') return 'No se ha encontrado ninguna cámara.';
  if (!window.isSecureContext) return 'La cámara necesita una conexión HTTPS.';
  if (error.isForPlayers) return error.message;
  return 'Algo ha fallado. Comprueba tu conexión e inténtalo otra vez.';
}
