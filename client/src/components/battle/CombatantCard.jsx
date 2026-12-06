import { Bar, StatusIcons, ELEMENT_STYLE } from '../ui';

export default function CombatantCard({
  combatant,
  isActive,
  isTargeted,
  selectable,
  onSelect,
  floaters = [],
  compact = false,
}) {
  const element = ELEMENT_STYLE[combatant.element] ?? ELEMENT_STYLE.neutral;
  const dead = !combatant.alive;

  const Wrapper = selectable ? 'button' : 'div';

  return (
    <Wrapper
      type={selectable ? 'button' : undefined}
      onClick={selectable ? onSelect : undefined}
      disabled={selectable ? dead : undefined}
      className={`relative w-full text-left rounded-2xl border p-4 transition-all duration-200
        ${dead ? 'opacity-35 grayscale' : ''}
        ${isActive ? 'border-amber-400/70 shadow-glow-strong' : 'border-white/10'}
        ${isTargeted ? 'ring-2 ring-rose-400/70 -translate-y-1' : ''}
        ${selectable && !dead ? 'hover:border-rose-400/60 hover:-translate-y-1 cursor-crosshair' : ''}
        ${combatant.side === 'player'
          ? 'bg-gradient-to-br from-azur-500/12 to-transparent'
          : 'bg-gradient-to-br from-rose-500/10 to-transparent'}`}
    >
      {/* Nombres flottants */}
      <div className="pointer-events-none absolute left-1/2 top-6 z-20">
        {floaters.map((floater) => (
          <div
            key={floater.id}
            className={`float-number absolute left-0 whitespace-nowrap font-mono font-bold text-lg ${floater.tone}`}
          >
            {floater.text}
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3">
        <div
          className={`text-4xl shrink-0 ${isActive && !dead ? 'animate-float' : ''}`}
          aria-hidden="true"
        >
          {dead ? '💀' : combatant.icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-display text-slate-100 truncate">{combatant.name}</p>
            {combatant.isBoss && (
              <span className="text-[10px] uppercase tracking-widest text-rose-300 border border-rose-400/40 rounded px-1.5 py-0.5">
                Boss
              </span>
            )}
            {combatant.defending && (
              <span className="text-[10px] uppercase tracking-widest text-sky-300" title="En posture défensive">
                🛡️ garde
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 uppercase tracking-widest">
            Niv. {combatant.level} · <span className={element.color}>{element.icon} {element.label}</span>
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <Bar value={combatant.hp} max={combatant.maxHp} tone="hp" label="PV" height="h-2.5" />
        {combatant.side === 'player' && (
          <Bar value={combatant.mp} max={combatant.maxMp} tone="mp" label="PM" height="h-2" />
        )}
      </div>

      <StatusIcons statuses={combatant.statuses} />

      {!compact && (
        <dl className="mt-3 grid grid-cols-4 gap-1 text-center">
          {[
            ['ATQ', combatant.stats.atk],
            ['MAG', combatant.stats.mag],
            ['DÉF', combatant.stats.def],
            ['VIT', combatant.stats.spd],
          ].map(([label, value]) => (
            <div key={label} className="rounded bg-black/30 border border-white/5 py-1">
              <dt className="text-[9px] text-slate-500 uppercase">{label}</dt>
              <dd className="font-mono text-xs text-slate-200">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Wrapper>
  );
}
