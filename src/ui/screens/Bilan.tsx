import { useRef, useState } from 'react';
import { useStore, openMission } from '../store';
import { computeStats } from '../../domain/stats';
import { addCustom } from '../../domain/progress';
import { applyImport, bilanText, exportJson, parseImport } from '../../domain/importExport';
import type { ImportResult, ParsedImport } from '../../domain/importExport';
import { Bar, Dialog, Switch, copyText, fmtDate } from '../components/common';
import { ICopy, IPlus } from '../icons';

export function Bilan() {
  const { cat, full, state, update, replace, reset, toast } = useStore();
  const st = computeStats(cat, state);
  const [manual, setManual] = useState<{ title: string; text: string } | null>(null);
  const [imp, setImp] = useState<{ parsed: ParsedImport; merge: ImportResult; replace: ImportResult } | null>(null);
  const [impErr, setImpErr] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [resetStep, setResetStep] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const doCopy = async (title: string, text: string) => {
    if (await copyText(text)) toast(`${title} copié`);
    else setManual({ title, text });
  };

  const doExport = async () => {
    const json = exportJson(state);
    const name = `carnet-vi-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde Carnet VI' }); return; }
    } catch (e) { if ((e as Error).name === 'AbortError') return; }
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Export lancé — si rien ne se télécharge, utilise « Copier le JSON »');
    } catch { setManual({ title: 'Export JSON', text: json }); }
  };

  const prepareImport = (text: string) => {
    setImpErr(null);
    try {
      const parsed = parseImport(text, full);
      setImp({ parsed, merge: applyImport(full, state, parsed, 'merge'), replace: applyImport(full, state, parsed, 'replace') });
      setShowPaste(false);
    } catch (e) { setImpErr((e as Error).message); }
  };

  return (
    <div className="screen">
      <div className="top"><h1>Bilan</h1></div>

      <section className="card">
        <div className="grid2">
          <div className="kpi"><b className="num">{st.priorityPct.toLocaleString('fr-FR')} %</b><span>prioritaires ({st.priorityDone}/{st.priority})</span></div>
          <div className="kpi"><b className="num">{st.globalPct.toLocaleString('fr-FR')} %</b><span>toutes fiches ({st.totalDone}/{st.total})</span></div>
          <div className="kpi"><b className="num">{st.subsDone}/{st.subs}</b><span>sous-objectifs</span></div>
          <div className="kpi"><b className="num">{st.wait} · {st.verify}</b><span>en attente · à vérifier</span></div>
        </div>
        <p className="dim" style={{ marginTop: 8 }}>Pourcentages du carnet uniquement, sans lien avec le 100 % officiel de GTA VI.</p>
      </section>

      <h2>Par catégorie</h2>
      <section className="card stack">
        {state.groupOrder.map((gid) => {
          const g = cat.groups.find((x) => x.id === gid); if (!g) return null;
          const v = st.byGroup[gid];
          return <div key={gid}><div className="row spread"><span>{g.icon} {g.title}</span><span className="num mute">{v.done}/{v.total}</span></div><Bar value={v.done} total={v.total} label={g.title} /></div>;
        })}
      </section>

      <h2>Réglages</h2>
      <section className="card">
        <div className="toggle"><span>Inclure les loisirs dans le % prioritaire</span><Switch on={state.settings.includeOptional} label="Inclure les loisirs" onChange={(v) => update((s) => ({ ...s, settings: { ...s.settings, includeOptional: v } }))} /></div>
        <div className="toggle"><span>Mode sans spoil (conséquences des choix cachées)</span><Switch on={state.settings.noSpoil} label="Mode sans spoil" onChange={(v) => update((s) => ({ ...s, settings: { ...s.settings, noSpoil: v } }))} /></div>
        <div className="toggle"><span>Afficher les codes sans confirmation</span><Switch on={state.settings.spoilers} label="Afficher les solutions" onChange={(v) => update((s) => ({ ...s, settings: { ...s.settings, spoilers: v } }))} /></div>
        <button className="btn small ghost" onClick={() => update((s) => ({ ...s, settings: { ...s.settings, onboarded: false } }))}>Revoir le mode d’emploi</button>
        <label className="dim" htmlFor="slot" style={{ display: 'block', marginTop: 8 }}>Sauvegarde PS5 suivie (nom ou emplacement)</label>
        <input id="slot" className="field" style={{ marginTop: 4 }} placeholder="ex. Manuelle 3 — avant Checking Out" value={state.saveSlot ?? ''} onChange={(e) => update((s) => ({ ...s, saveSlot: e.target.value || undefined }))} />
      </section>

      <h2>Notes générales</h2>
      <textarea className="field" aria-label="Notes générales" placeholder="Codes de ta partie, rappels…" value={state.generalNotes ?? ''} onChange={(e) => update((s) => ({ ...s, generalNotes: e.target.value || undefined }))} />

      <h2>Sauvegarde</h2>
      <section className="card stack">
        <button className="btn primary block" onClick={() => doCopy('Bilan', bilanText(cat, state))}><ICopy /> Copier mon bilan (pour ChatGPT ou Claude)</button>
        <div className="grid2">
          <button className="btn" onClick={doExport}>Exporter JSON</button>
          <button className="btn" onClick={() => doCopy('JSON', exportJson(state))}>Copier le JSON</button>
        </div>
        <div className="grid2">
          <button className="btn" onClick={() => fileRef.current?.click()}>Importer un fichier</button>
          <button className="btn" onClick={() => setShowPaste(true)}>Coller un JSON</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json,text/plain" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) prepareImport(await f.text()); e.target.value = ''; }} />
        {impErr && <div className="warnbox" role="alert">{impErr}</div>}
        <p className="dim">Formats acceptés : export Carnet VI, missions.json de l’ancien carnet, {'{ "statuses": {…} }'} ou {'{ "done": [...] }'}. Rien n’est écrasé sans ta confirmation.</p>
      </section>

      <h2>Mes fiches personnelles</h2>
      <button className="btn block" onClick={() => setAddOpen(true)}><IPlus /> Ajouter une mission ou une note</button>
      {state.custom.map((c) => <button key={c.id} className="card" style={{ width: '100%', textAlign: 'left', display: 'block', marginTop: 8 }} onClick={() => openMission(c.id)}><b>{c.title}</b></button>)}

      <h2>Historique</h2>
      <section className="card hist">
        {state.history.length === 0 ? <p className="dim">Aucune action enregistrée pour l’instant.</p> : state.history.slice(0, 60).map((h, k) => (
          <div key={k}><time>{fmtDate(h.t)}</time><span><b>{h.label}</b><br /><span className="mute">{h.action}</span></span></div>
        ))}
      </section>

      <h2>Zone sensible</h2>
      <button className="btn danger block" onClick={() => setResetStep(1)}>Réinitialiser la progression</button>
      <p className="dim" style={{ marginTop: 6 }}>Carnet basé sur {cat.missions.length} fiches · catalogue {cat.version} · ancien suivi : {cat.historicalCompletedIds.length} numéros historiques conservés sans correspondance inventée.</p>

      <Dialog open={!!manual} title={`Copier : ${manual?.title ?? ''}`} onClose={() => setManual(null)}>
        <p className="mute">La copie automatique a été refusée par le navigateur. Sélectionne le texte puis copie-le.</p>
        <textarea className="field" style={{ minHeight: 220, fontSize: 13 }} readOnly value={manual?.text ?? ''} onFocus={(e) => e.currentTarget.select()} />
        <button className="btn block" style={{ marginTop: 10 }} onClick={() => setManual(null)}>Fermer</button>
      </Dialog>

      <Dialog open={showPaste} title="Coller un JSON" onClose={() => setShowPaste(false)}>
        <textarea className="field" style={{ minHeight: 200, fontSize: 13 }} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='{"app":"carnet-vi", …}' />
        <button className="btn primary block" style={{ marginTop: 10 }} disabled={!paste.trim()} onClick={() => prepareImport(paste)}>Analyser</button>
        {impErr && <div className="warnbox" style={{ marginTop: 8 }} role="alert">{impErr}</div>}
      </Dialog>

      <Dialog open={!!imp} title="Importer cette sauvegarde ?" onClose={() => setImp(null)}>
        {imp && (
          <>
            <p className="mute">Format : {imp.parsed.source}. {imp.merge.changes.length} changement(s) en fusion, {imp.replace.changes.length} en remplacement.{imp.parsed.unknownIds.length ? ` ${imp.parsed.unknownIds.length} identifiant(s) inconnu(s) ignoré(s).` : ''}</p>
            <div className="diff">
              {imp.replace.changes.slice(0, 80).map((c) => <div key={c.id} className={c.regression ? 'reg' : ''}><b>{c.title}</b> : {c.from} → {c.to}{c.regression ? ' (perte de validation)' : ''}</div>)}
              {imp.replace.changes.length === 0 && <div>Aucune différence.</div>}
            </div>
            <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => { replace(imp.merge.state); setImp(null); toast('Import fusionné'); }}>Fusionner (ne décoche rien)</button>
            <button className={`btn block ${imp.replace.regressions.length ? 'danger' : ''}`} style={{ marginTop: 8 }} onClick={() => { replace(imp.replace.state); setImp(null); toast('Sauvegarde remplacée'); }}>
              Remplacer{imp.replace.regressions.length ? ` (retire ${imp.replace.regressions.length} validation(s))` : ''}
            </button>
            <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => setImp(null)}>Annuler</button>
          </>
        )}
      </Dialog>

      <Dialog open={resetStep > 0} title="Réinitialiser ?" onClose={() => setResetStep(0)}>
        <p className="mute">Toutes les coches, notes et préparations reviendront à l’état initial du carnet (23 fiches terminées + tes confirmations, comme Linda). Exporte d’abord ton JSON si tu veux pouvoir revenir en arrière.</p>
        {resetStep === 1 ? (
          <div className="grid2" style={{ marginTop: 12 }}>
            <button className="btn" onClick={() => setResetStep(0)}>Annuler</button>
            <button className="btn danger" onClick={() => setResetStep(2)}>Continuer</button>
          </div>
        ) : (
          <button className="btn danger block" style={{ marginTop: 12 }} onClick={() => { reset(); setResetStep(0); toast('Progression réinitialisée'); }}>Oui, tout réinitialiser</button>
        )}
      </Dialog>

      <AddCustom open={addOpen} onClose={() => setAddOpen(false)} onAdd={(t, g, subs, note) => { update((s) => addCustom(s, t, g, subs, note)); setAddOpen(false); toast('Fiche ajoutée'); }} />
    </div>
  );
}

function AddCustom({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (t: string, g: string, subs: string[], note?: string) => void }) {
  const { cat } = useStore();
  const [t, setT] = useState(''); const [g, setG] = useState('optional'); const [subs, setSubs] = useState(''); const [note, setNote] = useState('');
  return (
    <Dialog open={open} title="Nouvelle fiche personnelle" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) { onAdd(t, g, subs.split('\n'), note || undefined); setT(''); setSubs(''); setNote(''); } }} className="stack">
        <label className="dim" htmlFor="ct">Titre</label>
        <input id="ct" className="field" value={t} onChange={(e) => setT(e.target.value)} required />
        <label className="dim" htmlFor="cg">Catégorie</label>
        <select id="cg" className="field" value={g} onChange={(e) => setG(e.target.value)}>{cat.groups.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        <label className="dim" htmlFor="cs">Sous-objectifs (un par ligne, facultatif)</label>
        <textarea id="cs" className="field" value={subs} onChange={(e) => setSubs(e.target.value)} />
        <label className="dim" htmlFor="cn">Note</label>
        <textarea id="cn" className="field" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn primary block" type="submit" disabled={!t.trim()}>Ajouter</button>
      </form>
    </Dialog>
  );
}
