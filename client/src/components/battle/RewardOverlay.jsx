import { Panel, Chip } from '../ui';

export default function RewardOverlay({ outcome, onContinue, busy }) {
  if (!outcome) return null;

  const titles = {
    victory: { icon: '🏆', label: 'Victoire', tone: 'text-emerald-300' },
    defeat: { icon: '💀', label: 'Défaite', tone: 'text-rose-400' },
    fled: { icon: '🏃', label: 'Repli', tone: 'text-slate-300' },
  };
  const head = titles[outcome.status] ?? titles.fled;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <Panel glow className="relative w-full max-w-lg p-8 text-center animate-pop-in">
        <div className="text-6xl mb-3" aria-hidden="true">{head.icon}</div>
        <h2 className={`text-3xl font-display ${head.tone}`}>{head.label}</h2>

        {outcome.status === 'victory' && (
          <>
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              <Chip className="text-violet-300">+{outcome.xp} XP</Chip>
              <Chip className="text-amber-300">+{outcome.gold} or</Chip>
            </div>

            {outcome.items?.length > 0 && (
              <div className="mt-4">
                <p className="stat-key mb-2">Butin</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {outcome.items.map((entry) => (
                    <Chip key={entry.itemId} className="text-emerald-300">
                      {entry.item?.icon} {entry.item?.name} ×{entry.quantity}
                    </Chip>
                  ))}
                </div>
              </div>
            )}

            {outcome.levelsGained > 0 && (
              <div className="mt-5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 animate-pulseGlow">
                <p className="font-display text-amber-200 text-lg">
                  Niveau {outcome.newLevel} atteint !
                </p>
                <p className="text-sm text-amber-100/80 mt-1">
                  +{outcome.statPointsGained} points de caractéristique ·
                  +{outcome.skillPointsGained} point(s) de compétence · PV et PM restaurés
                </p>
              </div>
            )}

            {outcome.story?.victoryLines?.length > 0 && (
              <div className="mt-6 text-left space-y-3 border-t border-white/10 pt-5">
                {outcome.story.victoryLines.map((line, index) => (
                  <div key={index} className="flex gap-3">
                    <span className="text-2xl shrink-0" aria-hidden="true">{line.portrait}</span>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.2em] text-azur-300">{line.speaker}</p>
                      <p className="text-slate-200 text-sm leading-relaxed">{line.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {outcome.story?.applied?.text && (
              <p className="mt-5 text-sm text-slate-300 italic leading-relaxed">
                {outcome.story.applied.text}
              </p>
            )}
          </>
        )}

        {outcome.status === 'defeat' && (
          <p className="mt-5 text-slate-300 leading-relaxed">
            Vous vous réveillez au Relais, la moitié des forces récupérées.
            {outcome.lostGold > 0 && ` Il vous manque ${outcome.lostGold} pièces.`}
          </p>
        )}

        {outcome.status === 'fled' && (
          <p className="mt-5 text-slate-300">Vous décrochez du combat. Aucun gain, aucune perte.</p>
        )}

        <button type="button" className="btn-primary w-full mt-8 py-3" onClick={onContinue} disabled={busy}>
          Continuer
        </button>
      </Panel>
    </div>
  );
}
