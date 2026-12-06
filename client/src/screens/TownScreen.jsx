import { useGame } from '../store/useGame';
import { Panel, SectionTitle, Bar, Chip } from '../components/ui';

const STAT_ROWS = [
  ['atk', 'Attaque'],
  ['mag', 'Magie'],
  ['def', 'Défense'],
  ['res', 'Résistance'],
  ['spd', 'Vitesse'],
];

export default function TownScreen() {
  const character = useGame((s) => s.character);
  const story = useGame((s) => s.story);
  const setScreen = useGame((s) => s.setScreen);
  const rest = useGame((s) => s.rest);
  const busy = useGame((s) => s.busy);

  if (!character) return null;

  const restCost = character.level <= 2 ? 0 : character.level * 12;
  const hurt = character.hp < character.maxHp || character.mp < character.maxMp;
  const chapter = story?.chapter;

  const actions = [
    {
      id: 'story',
      icon: '📖',
      title: story?.complete ? 'Campagne terminée' : 'Poursuivre l’histoire',
      description: story?.complete
        ? 'Le monde brille de nouveau. L’exploration libre reste ouverte.'
        : chapter
          ? `${chapter.title} — étape ${Math.min(chapter.progress + 1, chapter.total)} / ${chapter.total}`
          : 'Reprendre le fil du récit.',
      onClick: () => setScreen('story'),
      accent: 'from-violet-500/20',
      disabled: story?.complete,
    },
    {
      id: 'map',
      icon: '🗺️',
      title: 'Partir en exploration',
      description: `${character.unlockedZones.length} zone(s) accessible(s) pour monter en niveau et farmer du butin.`,
      onClick: () => setScreen('map'),
      accent: 'from-emerald-500/20',
    },
    {
      id: 'shop',
      icon: '🪙',
      title: 'Échoppe',
      description: 'Acheter potions, armes et armures. Revendre le surplus à 40% du prix.',
      onClick: () => setScreen('shop'),
      accent: 'from-amber-500/20',
    },
    {
      id: 'skills',
      icon: '🌟',
      title: 'Arbre de talents',
      description:
        character.statPoints > 0 || character.skillPoints > 0
          ? `${character.statPoints} pt(s) de caractéristique et ${character.skillPoints} pt(s) de compétence à dépenser.`
          : 'Consulter les compétences apprises et les branches à venir.',
      onClick: () => setScreen('skills'),
      accent: 'from-sky-500/20',
      highlight: character.statPoints > 0 || character.skillPoints > 0,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="🏛️"
        title="Le Relais"
        subtitle="Dernier village encore éclairé. On y dort, on y achète, et on en repart toujours."
        right={
          <button
            type="button"
            className="btn-warm"
            disabled={busy || !hurt}
            onClick={() => rest()}
            title={hurt ? undefined : 'Vous êtes déjà au maximum'}
          >
            🛏️ Se reposer {restCost > 0 ? `(${restCost} po)` : '(gratuit)'}
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Colonne principale */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              className={`panel card-hover text-left p-5 bg-gradient-to-br ${action.accent} to-transparent
                          disabled:opacity-50 disabled:hover:translate-y-0
                          ${action.highlight ? 'ring-1 ring-amber-400/40' : ''}`}
            >
              <div className="text-3xl mb-3" aria-hidden="true">{action.icon}</div>
              <h3 className="font-display text-lg text-slate-100">{action.title}</h3>
              <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{action.description}</p>
            </button>
          ))}
        </div>

        {/* Fiche personnage */}
        <Panel className="p-5">
          <h3 className="font-display text-lg mb-4 flex items-center gap-2">
            <span aria-hidden="true">{character.classIcon}</span> Fiche
          </h3>

          <div className="space-y-3 mb-5">
            <Bar value={character.hp} max={character.maxHp} tone="hp" label="Points de vie" />
            <Bar value={character.mp} max={character.maxMp} tone="mp" label="Points de magie" />
            <Bar value={character.xp} max={character.xpToNext} tone="xp" label="Expérience" />
          </div>

          <dl className="grid grid-cols-2 gap-2 mb-5">
            {STAT_ROWS.map(([key, label]) => (
              <div key={key} className="rounded-lg bg-black/30 border border-white/5 px-3 py-2">
                <dt className="stat-key">{label}</dt>
                <dd className="font-mono text-slate-100">{character.stats[key]}</dd>
              </div>
            ))}
            <div className="rounded-lg bg-black/30 border border-white/5 px-3 py-2">
              <dt className="stat-key">Critique</dt>
              <dd className="font-mono text-slate-100">
                {Math.round(character.stats.critRate * 100)}%
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2">
            <Chip>⚔️ {character.victories} victoires</Chip>
            <Chip>💀 {character.defeats} défaites</Chip>
            <Chip>📚 {character.story.completedChapters.length}/5 chapitres</Chip>
          </div>

          <div className="mt-5 space-y-2 text-sm">
            <p className="stat-key">Équipement</p>
            {['weapon', 'armor', 'accessory'].map((slot) => {
              const item = character.equipment[slot];
              const labels = { weapon: 'Arme', armor: 'Armure', accessory: 'Accessoire' };
              return (
                <div key={slot} className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 text-xs uppercase tracking-wider">{labels[slot]}</span>
                  <span className="text-slate-200 truncate">
                    {item ? `${item.icon} ${item.name}` : <em className="text-slate-600">vide</em>}
                  </span>
                </div>
              );
            })}
          </div>

          <button type="button" className="btn-ghost w-full mt-5" onClick={() => setScreen('inventory')}>
            🎒 Gérer l’équipement
          </button>
        </Panel>
      </div>
    </div>
  );
}
