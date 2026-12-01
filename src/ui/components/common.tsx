import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { DisplayStatus, Mission, ProgressState, Catalog } from '../../domain/types';
import { STATUS_LABEL, displayStatus, checkedCount } from '../../domain/progress';
import { ICheck } from '../icons';

export function Check({ on, partial, onClick, label, prep, round }: { on: boolean; partial?: boolean; onClick: () => void; label: string; prep?: boolean; round?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on ? true : partial ? 'mixed' : false}
      aria-label={label}
      className={`check${on ? ' on' : partial ? ' partial' : ''}${prep ? ' prep' : ''}${round ? ' round' : ''}`}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      <span>{on && <ICheck />}</span>
    </button>
  );
}

export function StatusBadge({ s }: { s: DisplayStatus }) {
  return <span className={`badge b-${s}`}>{STATUS_LABEL[s]}</span>;
}

export function MissionBadges({ m, cat, state, compact }: { m: Mission; cat: Catalog; state: ProgressState; compact?: boolean }) {
  const ds = displayStatus(cat, state, m.id);
  const n = checkedCount(cat, state, m.id);
  return (
    <span className="meta">
      <StatusBadge s={ds} />
      {m.sub.length > 0 && <span className="badge num">{n}/{m.sub.length}</span>}
      {m.priority === 'urgent' && <span className="badge b-urgent">Urgent</span>}
      {m.guide.missable === 'yes' && <span className="badge b-miss">Manquable</span>}
      {m.guide.uniqueReward && <span className="badge b-unique">Unique</span>}
      {!compact && m.priority === 'optional' && <span className="badge">Facultatif</span>}
      {state.missions[m.id]?.pinned && <span className="badge b-unique">Épinglée</span>}
    </span>
  );
}

export function DepthBadge({ depth }: { depth: 'full' | 'partial' | 'base' }) {
  const t = { full: 'Guide enrichi', partial: 'Guide partiel', base: 'Guide de base — non enrichi' }[depth];
  return <span className={`badge b-${depth}`}>{t}</span>;
}

export function Bar({ value, total, label }: { value: number; total: number; label?: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={label}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="ring" role="img" aria-label={`${label} : ${pct} %`}>
      <svg viewBox="0 0 120 120">
        <defs>
          <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2fe0ff" /><stop offset=".5" stopColor="#9d6bff" /><stop offset="1" stopColor="#ff4fa3" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} stroke="rgba(255,255,255,.08)" strokeWidth="11" fill="none" />
        <circle cx="60" cy="60" r={r} stroke="url(#rg)" strokeWidth="11" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, pct) / 100)} />
      </svg>
      <div className="val"><div><b className="num">{pct.toLocaleString('fr-FR')}%</b><small>{sub}</small></div></div>
    </div>
  );
}

export function Dialog({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><b>{title}</b>{children}</div>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch${on ? ' on' : ''}`} onClick={() => onChange(!on)} />;
}

/** Copie dans le presse-papiers ; renvoie false si refusée (l’appelant affiche alors le texte à copier). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}

export const fmtDate = (iso: string) => {
  try { return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch { return iso; }
};
