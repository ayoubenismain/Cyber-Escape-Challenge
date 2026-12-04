import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/spectral/400.css';
import '@fontsource/spectral/500.css';
import '@fontsource/special-elite/400.css';
import '@fontsource/caveat/500.css';
import '@fontsource/vt323/400.css';
import './styles/main.css';
import './styles/os.css';
import './styles/eras.css';
import { Game } from './core/Game.js';

/**
 * Public integration entry point.
 * The main museum can mount the experience into any element:
 *
 *   import { mountCyberEscape } from 'cyber-escape-challenge';
 *   const app = await mountCyberEscape(el, { adapter: museumAdapter });
 *   // later: app.destroy();
 *
 * `adapter` (optional) = { onEvent(evt), validateAnswer({sessionId, challengeId, answer}), returnToMuseum() }
 */
export async function mountCyberEscape(container, options = {}) {
  const game = new Game(container, options);
  await game.init();
  return { game, destroy: () => game.dispose() };
}

const auto = document.getElementById('cyber-escape');
if (auto) {
  document.fonts?.ready.finally(() => {
    mountCyberEscape(auto).then(({ game }) => { if (import.meta.env.DEV) window.__game = game; })
      .catch((e) => { console.error(e); auto.textContent = 'Erreur de chargement : ' + e.message; });
  });
}
