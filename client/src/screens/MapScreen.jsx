import { useGame } from '../store/useGame';
import { Panel, SectionTitle, ElementTag, Chip } from '../components/ui';

export default function MapScreen() {
  const catalog = useGame((s) => s.catalog);
  const character = useGame((s) => s.character);
  const startBattle = useGame((s) => s.startBattle);
  const busy = useGame((s) => s.busy);

  if (!character || !catalog) return null;

  const unlocked = new Set(character.unlockedZones);
  const bestiary = new Map(catalog.bestiary.map((m) => [m.id, m]));

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="🗺️"
        title="Carte du monde"
        subtitle="Les rencontres sont générées côté serveur : composition, niveaux et butin sont tirés à chaque départ."
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {catalog.zones.map((zone) => {
          const open = unlocked.has(zone.id);
          const gap = character.level - zone.recommendedLevel;
          const danger =
            gap >= 3 ? { label: 'Facile', tone: 'text-emerald-300' }
              : gap >= -1 ? { label: 'Équilibré', tone: 'text-amber-300' }
                : { label: 'Dangereux', tone: 'text-rose-300' };

          return (
            <Panel
              key={zone.id}
              className={`p-5 flex flex-col ${open ? 'card-hover' : 'opacity-55'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-4xl" aria-hidden="true">{zone.icon}</div>
                <ElementTag element={zone.element} />
              </div>

              <h3 className="mt-3 font-display text-lg text-slate-100">{zone.name}</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed flex-1">{zone.description}</p>

              <div className="flex flex-wrap gap-2 mt-4">
                <Chip>Niv. {zone.levelRange[0]}–{zone.levelRange[1]}</Chip>
                <Chip>{zone.groupSize[0]}–{zone.groupSize[1]} ennemis</Chip>
                <Chip className={danger.tone}>{danger.label}</Chip>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {zone.pool.map((monsterId) => {
                  const monster = bestiary.get(monsterId);
                  return (
                    <span
                      key={monsterId}
                      title={monster?.name}
                      className="text-lg"
                      aria-label={monster?.name}
                    >
                      {monster?.icon ?? '❓'}
                    </span>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-primary w-full mt-5"
                disabled={!open || busy || character.hp <= 0}
                onClick={() => startBattle(zone.id)}
              >
                {open ? '⚔️ Chercher un combat' : '🔒 Zone verrouillée'}
              </button>

              {!open && (
                <p className="text-[11px] text-slate-500 mt-2 text-center">
                  Débloquée en avançant dans la campagne.
                </p>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
