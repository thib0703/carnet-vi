import { createRoot } from 'react-dom/client';
import { App } from './ui/App';

function boot() {
  const el = document.getElementById('root');
  if (!el) return;
  try {
    createRoot(el).render(<App />);
  } catch (e) {
    el.innerHTML = '<div style="padding:24px;color:#fff">Impossible de démarrer le carnet. Recharge la page. Ta progression locale n’est pas effacée.</div>';
    console.error(e);
  }
  // Fonctionnement hors ligne quand l’app est servie depuis son propre domaine (PWA).
  // Les environnements qui refusent les service workers (aperçu intégré) continuent sans.
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && document.querySelector('link[rel=manifest]')) {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    }
  } catch { /* ignoré */ }
}
boot();
