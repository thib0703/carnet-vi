import { useEffect, useState } from 'react';
import { StoreProvider, useStore, parseHash, go } from './store';
import type { Route } from './store';
import { Home } from './screens/Home';
import { Checklist } from './screens/Checklist';
import { MissionScreen } from './screens/Mission';
import { Prep } from './screens/Prep';
import { Plans } from './screens/Plans';
import { Bilan } from './screens/Bilan';
import { IHome, IList, IBag, IMapPin, IGear } from './icons';

const TABS = [
  { key: 'accueil', label: 'Accueil', Icon: IHome },
  { key: 'checklist', label: 'Missions', Icon: IList },
  { key: 'plans', label: 'Carte', Icon: IMapPin },
  { key: 'preparer', label: 'Inventaire', Icon: IBag },
] as const;

function Shell() {
  const { cat, state, saveError, loadWarning, toastMsg } = useStore();
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash, cat, state));
  const [warn, setWarn] = useState(loadWarning);
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash, cat, state));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, [cat, state]);
  useEffect(() => { if (route.name !== 'fiche') window.scrollTo(0, 0); }, [route.name]);
  const active = route.name === 'fiche' ? 'checklist' : route.name === 'bilan' ? '' : route.name;

  return (
    <div className="app">
      {saveError && <div className="warnbox banner" role="alert">{saveError}</div>}
      {warn && <div className="infobox banner" role="status">{warn} <button className="btn small ghost" onClick={() => setWarn(undefined)}>OK</button></div>}
      <header className="brandbar">
        <span className="brand-side" />
        <button className="brand" onClick={() => go('accueil')} aria-label="Carnet VI, accueil">CARNET<span> VI</span></button>
        <button className={`icon-btn brand-side${route.name === 'bilan' ? ' on' : ''}`} aria-label="Sauvegarde et réglages" onClick={() => go('bilan')}><IGear /></button>
      </header>
      <main>
        {route.name === 'accueil' && <Home />}
        {route.name === 'checklist' && <Checklist />}
        {route.name === 'fiche' && <MissionScreen id={route.id} />}
        {route.name === 'preparer' && <Prep />}
        {route.name === 'plans' && <Plans />}
        {route.name === 'bilan' && <Bilan />}
      </main>
      <div className="tabbar">
        <nav aria-label="Navigation principale">
          {TABS.map(({ key, label, Icon }) => (
            <button key={key} className={active === key ? 'on' : ''} aria-current={active === key ? 'page' : undefined} onClick={() => go(key)}>
              <Icon /><span>{label}</span>
            </button>
          ))}
        </nav>
      </div>
      {toastMsg && <div className="toast" role="status" aria-live="polite">{toastMsg}</div>}
    </div>
  );
}

export function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
