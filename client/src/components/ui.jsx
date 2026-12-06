import { useEffect } from 'react';

/* ------------------------------------------------------------------ */
/*  Primitives d'interface                                             */
/* ------------------------------------------------------------------ */

export function Panel({ children, className = '', glow = false, as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`${glow ? 'panel-glow' : 'panel'} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ icon, title, subtitle, right }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-display text-slate-100 flex items-center gap-2">
          {icon && <span aria-hidden="true">{icon}</span>}
          {title}
        </h2>
        {subtitle && <p className="text-sm text-slate-400 mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/** Barre de progression (PV, PM, XP…). */
export function Bar({ value, max, tone = 'hp', label, showNumbers = true, height = 'h-3' }) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const tones = {
    hp: 'from-emerald-400 to-emerald-600',
    hpLow: 'from-rose-400 to-rose-600',
    mp: 'from-sky-400 to-blue-600',
    xp: 'from-violet-400 to-fuchsia-600',
    atb: 'from-amber-300 to-amber-500',
  };
  const key = tone === 'hp' && ratio <= 0.3 ? 'hpLow' : tone;

  return (
    <div className="w-full">
      {(label || showNumbers) && (
        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
          <span className="uppercase tracking-widest">{label}</span>
          {showNumbers && (
            <span>
              {Math.round(value)}
              <span className="text-slate-600"> / {Math.round(max)}</span>
            </span>
          )}
        </div>
      )}
      <div className={`w-full ${height} rounded-full bg-black/50 border border-white/10 overflow-hidden`}>
        <div
          className={`h-full rounded-full bg-gradient-to-r ${tones[key]} transition-[width] duration-500 ease-out`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

export function Chip({ children, className = '', title }) {
  return (
    <span className={`chip ${className}`} title={title}>
      {children}
    </span>
  );
}

export function Spinner({ label = 'Chargement…' }) {
  return (
    <div className="flex items-center gap-3 text-slate-400 text-sm">
      <span className="inline-block w-4 h-4 rounded-full border-2 border-azur-400/30 border-t-azur-400 animate-spin" />
      {label}
    </div>
  );
}

export function EmptyState({ icon = '∅', title, hint }) {
  return (
    <div className="text-center py-10 px-6">
      <div className="text-4xl mb-3 opacity-60">{icon}</div>
      <p className="text-slate-300 font-medium">{title}</p>
      {hint && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      />
      <Panel
        glow
        className={`relative w-full ${width} p-6 animate-pop-in max-h-[85vh] overflow-y-auto`}
      >
        {title && <h3 className="text-xl font-display mb-4 text-slate-100">{title}</h3>}
        {children}
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Éléments de jeu                                                    */
/* ------------------------------------------------------------------ */

export const RARITY_STYLE = {
  common: 'text-slate-300 border-slate-500/40',
  uncommon: 'text-emerald-300 border-emerald-500/40',
  rare: 'text-sky-300 border-sky-500/40',
  epic: 'text-fuchsia-300 border-fuchsia-500/40',
};

export const ELEMENT_STYLE = {
  neutral: { label: 'Neutre', color: 'text-slate-300', icon: '◇' },
  fire: { label: 'Feu', color: 'text-orange-400', icon: '🔥' },
  water: { label: 'Eau', color: 'text-sky-400', icon: '💧' },
  earth: { label: 'Terre', color: 'text-lime-400', icon: '🪨' },
  wind: { label: 'Vent', color: 'text-teal-300', icon: '🌪️' },
  light: { label: 'Lumière', color: 'text-amber-200', icon: '✨' },
  dark: { label: 'Ténèbres', color: 'text-violet-400', icon: '🌑' },
};

export function ElementTag({ element }) {
  const info = ELEMENT_STYLE[element] ?? ELEMENT_STYLE.neutral;
  return (
    <span className={`chip ${info.color}`}>
      <span aria-hidden="true">{info.icon}</span>
      {info.label}
    </span>
  );
}

/** Affichage d'un bonus de stats (objets). */
export function BonusList({ bonus, primaryLabels }) {
  const entries = Object.entries(bonus ?? {}).filter(([, value]) => value);
  if (entries.length === 0) return null;

  const labels = {
    atk: 'ATQ', mag: 'MAG', def: 'DÉF', res: 'RÉS', spd: 'VIT',
    maxHp: 'PV max', maxMp: 'PM max',
    critRate: 'Crit.', critDamage: 'Dég. crit.', evasion: 'Esquive', accuracy: 'Précision',
    ...(primaryLabels ?? {}),
  };

  return (
    <ul className="flex flex-wrap gap-1.5 mt-2">
      {entries.map(([key, value]) => {
        const isRatio = ['critRate', 'critDamage', 'evasion', 'accuracy'].includes(key);
        const display = isRatio ? `${value > 0 ? '+' : ''}${Math.round(value * 100)}%` : `${value > 0 ? '+' : ''}${value}`;
        return (
          <li
            key={key}
            className={`text-[11px] font-mono px-1.5 py-0.5 rounded border ${
              value > 0 ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/5'
                        : 'text-rose-300 border-rose-500/30 bg-rose-500/5'
            }`}
          >
            {labels[key] ?? key} {display}
          </li>
        );
      })}
    </ul>
  );
}

export function StatusIcons({ statuses = [] }) {
  if (statuses.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {statuses.map((status) => (
        <span
          key={status.id}
          title={`${status.name} — ${status.description} (${status.duration} tour${status.duration > 1 ? 's' : ''})`}
          className="text-[11px] px-1.5 py-0.5 rounded border border-white/15 bg-black/40 font-mono"
        >
          {status.icon} {status.duration}
          {status.stacks > 1 && <sup className="text-azur-300">×{status.stacks}</sup>}
        </span>
      ))}
    </div>
  );
}
