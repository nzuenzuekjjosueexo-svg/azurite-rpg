import { useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel, SectionTitle, Chip, ELEMENT_STYLE } from '../components/ui';

const STATS = [
  { id: 'str', label: 'Force', hint: 'Attaque physique, un peu de défense' },
  { id: 'agi', label: 'Agilité', hint: 'Vitesse, esquive, précision' },
  { id: 'int', label: 'Intelligence', hint: 'Magie, PM, résistance' },
  { id: 'vit', label: 'Vitalité', hint: 'PV, défense' },
  { id: 'luck', label: 'Chance', hint: 'Critiques, butin' },
];

export default function SkillsScreen() {
  const character = useGame((s) => s.character);
  const catalog = useGame((s) => s.catalog);
  const allocate = useGame((s) => s.allocate);
  const learnSkill = useGame((s) => s.learnSkill);
  const busy = useGame((s) => s.busy);

  const [draft, setDraft] = useState({});

  if (!character) return null;

  const spent = Object.values(draft).reduce((sum, value) => sum + value, 0);
  const remaining = character.statPoints - spent;

  const tiers = [1, 2, 3];
  const byTier = (tier) => character.skills.tree.filter((skill) => skill.tier === tier);
  const skillName = (id) => catalog?.skills?.[id]?.name ?? id;

  const bump = (stat, delta) => {
    setDraft((previous) => {
      const next = { ...previous, [stat]: Math.max(0, (previous[stat] ?? 0) + delta) };
      const total = Object.values(next).reduce((sum, value) => sum + value, 0);
      if (total > character.statPoints) return previous;
      return next;
    });
  };

  const confirm = async () => {
    const cleaned = Object.fromEntries(Object.entries(draft).filter(([, value]) => value > 0));
    if (Object.keys(cleaned).length === 0) return;
    const result = await allocate(cleaned);
    if (result) setDraft({});
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="🌟"
        title="Caractéristiques & talents"
        subtitle="Chaque niveau donne 3 points de caractéristique, 1 point de compétence, et la croissance automatique de votre classe."
        right={
          <div className="flex gap-2">
            <Chip className={character.statPoints > 0 ? 'text-amber-300' : ''}>
              {remaining} pt(s) de carac.
            </Chip>
            <Chip className={character.skillPoints > 0 ? 'text-amber-300' : ''}>
              {character.skillPoints} pt(s) de compét.
            </Chip>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Caractéristiques */}
        <Panel className="p-5 h-fit">
          <h3 className="font-display text-lg mb-4">Caractéristiques</h3>
          <div className="space-y-3">
            {STATS.map((stat) => {
              const current = character.primary[stat.id];
              const added = draft[stat.id] ?? 0;
              return (
                <div key={stat.id} className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-100">{stat.label}</p>
                      <p className="text-[11px] text-slate-500">{stat.hint}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="btn-ghost w-8 h-8 p-0"
                        disabled={added === 0}
                        onClick={() => bump(stat.id, -1)}
                      >
                        −
                      </button>
                      <span className="font-mono w-14 text-center">
                        {current}
                        {added > 0 && <span className="text-emerald-400"> +{added}</span>}
                      </span>
                      <button
                        type="button"
                        className="btn-ghost w-8 h-8 p-0"
                        disabled={remaining <= 0}
                        onClick={() => bump(stat.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 mt-4">
            <button
              type="button"
              className="btn-primary flex-1"
              disabled={busy || spent === 0}
              onClick={confirm}
            >
              Valider {spent > 0 ? `(${spent})` : ''}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={spent === 0}
              onClick={() => setDraft({})}
            >
              Annuler
            </button>
          </div>

          <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
            La répartition est définitive : le serveur refuse toute dépense supérieure au solde.
          </p>
        </Panel>

        {/* Arbre de compétences */}
        <div className="lg:col-span-2 space-y-5">
          {tiers.map((tier) => (
            <div key={tier}>
              <p className="stat-key mb-2">Palier {tier}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {byTier(tier).map((skill) => {
                  const element = ELEMENT_STYLE[skill.element] ?? ELEMENT_STYLE.neutral;
                  const locked = !skill.known && !skill.unlockable;

                  return (
                    <Panel
                      key={skill.id}
                      className={`p-4 flex flex-col transition-colors
                        ${skill.known ? 'border-emerald-500/40 bg-emerald-500/5'
                          : skill.unlockable ? 'border-amber-400/40 bg-amber-500/5 card-hover'
                            : 'opacity-60'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-slate-100">
                          <span className="mr-1.5" aria-hidden="true">{skill.icon}</span>
                          {skill.name}
                        </p>
                        <span className="chip">{skill.spCost} PC</span>
                      </div>

                      <p className="text-sm text-slate-400 mt-2 flex-1">{skill.description}</p>

                      <div className="flex flex-wrap gap-1.5 mt-3 text-[10px] uppercase tracking-wider">
                        <span className={element.color}>{element.icon} {element.label}</span>
                        <span className="text-sky-300">{skill.mpCost} PM</span>
                        {skill.power > 0 && <span className="text-slate-500">×{skill.power} puissance</span>}
                        {skill.classId === null && <span className="text-violet-300">universelle</span>}
                      </div>

                      {skill.missingRequirements?.length > 0 && (
                        <p className="text-[11px] text-rose-300/80 mt-2">
                          Requiert : {skill.missingRequirements.map(skillName).join(', ')}
                        </p>
                      )}

                      <div className="mt-4">
                        {skill.known ? (
                          <span className="chip text-emerald-300">✔ Apprise</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary w-full text-xs py-2"
                            disabled={busy || locked}
                            onClick={() => learnSkill(skill.id)}
                          >
                            {locked ? '🔒 Verrouillée' : 'Apprendre'}
                          </button>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
