import { useGame } from '../store/useGame';
import { Bar } from './ui';

const NAV = [
  { id: 'town', label: 'Ville', icon: '🏛️' },
  { id: 'story', label: 'Histoire', icon: '📖' },
  { id: 'map', label: 'Carte', icon: '🗺️' },
  { id: 'inventory', label: 'Sac', icon: '🎒' },
  { id: 'skills', label: 'Talents', icon: '🌟' },
  { id: 'shop', label: 'Échoppe', icon: '🪙' },
  { id: 'saves', label: 'Parties', icon: '💾' },
];

export default function HeaderBar() {
  const character = useGame((s) => s.character);
  const screen = useGame((s) => s.screen);
  const setScreen = useGame((s) => s.setScreen);
  const busy = useGame((s) => s.busy);

  if (!character) return null;

  const pending = character.statPoints > 0 || character.skillPoints > 0;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-void-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3">
        <div className="flex flex-wrap items-center gap-4">
          {/* Identité */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 shrink-0 rounded-xl grid place-items-center text-2xl border border-white/10"
              style={{ background: `linear-gradient(140deg, ${character.accent}33, transparent)` }}
              aria-hidden="true"
            >
              {character.classIcon}
            </div>
            <div className="min-w-0">
              <p className="font-display text-slate-100 truncate">{character.name}</p>
              <p className="text-[11px] text-slate-500 uppercase tracking-widest truncate">
                {character.className} · Niv. {character.level}
              </p>
            </div>
          </div>

          {/* Jauges */}
          <div className="flex-1 min-w-[220px] grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Bar value={character.hp} max={character.maxHp} tone="hp" label="PV" />
            <Bar value={character.mp} max={character.maxMp} tone="mp" label="PM" />
            <Bar value={character.xp} max={character.xpToNext} tone="xp" label="XP" />
          </div>

          {/* Or */}
          <div className="text-right">
            <p className="stat-key">Or</p>
            <p className="font-mono text-amber-300 text-lg leading-tight">
              {character.gold.toLocaleString('fr-FR')}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {NAV.map((entry) => {
            const active = screen === entry.id;
            const badge = entry.id === 'skills' && pending;
            return (
              <button
                key={entry.id}
                type="button"
                disabled={busy}
                onClick={() => setScreen(entry.id)}
                className={`relative shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium border transition-all
                  ${active
                    ? 'border-azur-400/50 bg-azur-500/15 text-azur-100'
                    : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/5'}`}
              >
                <span className="mr-1.5" aria-hidden="true">{entry.icon}</span>
                {entry.label}
                {badge && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 animate-pulseGlow" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
