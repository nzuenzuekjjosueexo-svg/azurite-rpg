import { useEffect, useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel, SectionTitle, Chip, EmptyState } from '../components/ui';

export default function StoryScreen() {
  const story = useGame((s) => s.story);
  const character = useGame((s) => s.character);
  const advance = useGame((s) => s.storyAdvance);
  const choose = useGame((s) => s.storyChoice);
  const startStoryBattle = useGame((s) => s.startStoryBattle);
  const setScreen = useGame((s) => s.setScreen);
  const refreshStory = useGame((s) => s.refreshStory);
  const busy = useGame((s) => s.busy);

  const [lineIndex, setLineIndex] = useState(0);
  const [lastOutcome, setLastOutcome] = useState(null);

  const node = story?.node ?? null;

  useEffect(() => {
    setLineIndex(0);
  }, [node?.id]);

  useEffect(() => {
    if (!story) refreshStory();
  }, [story, refreshStory]);

  if (!story || !character) return null;

  if (story.complete || !node) {
    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
        <SectionTitle icon="📖" title="Campagne terminée" subtitle="Cinq chapitres, un monde rallumé." />
        <Panel glow className="p-8 text-center">
          <div className="text-6xl mb-4 animate-float" aria-hidden="true">💠</div>
          <p className="text-slate-300 max-w-xl mx-auto leading-relaxed">
            Le monde reperdra sa lumière. Peut-être dans trois cents ans. Ce sera le problème du
            dixième relais. En attendant, les zones restent ouvertes — et les boss reviennent.
          </p>
          <button type="button" className="btn-primary mt-6" onClick={() => setScreen('map')}>
            🗺️ Retourner à la carte
          </button>
        </Panel>
        <ChapterTimeline story={story} />
      </div>
    );
  }

  const accent = node.accent ?? '#38bdf8';

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="📖"
        title={node.chapterTitle}
        subtitle={node.chapterSubtitle}
        right={
          story.chapter && (
            <Chip>
              Étape {Math.min(story.chapter.progress + 1, story.chapter.total)} / {story.chapter.total}
            </Chip>
          )
        }
      />

      {lastOutcome && <OutcomeBanner outcome={lastOutcome} onClose={() => setLastOutcome(null)} />}

      {/* ---------------------------- Dialogue ---------------------------- */}
      {node.type === 'dialogue' && (
        <Panel glow className="p-6 sm:p-8" style={{ borderColor: `${accent}44` }}>
          <div className="space-y-4">
            {node.lines.slice(0, lineIndex + 1).map((line, index) => (
              <div
                key={`${node.id}-${index}`}
                className={`flex gap-4 animate-slide-up ${index === lineIndex ? '' : 'opacity-55'}`}
              >
                <div className="text-3xl shrink-0" aria-hidden="true">{line.portrait}</div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] mb-1" style={{ color: accent }}>
                    {line.speaker}
                  </p>
                  <p className="text-slate-200 leading-relaxed">{line.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-end">
            {lineIndex < node.lines.length - 1 ? (
              <button type="button" className="btn-ghost" onClick={() => setLineIndex((i) => i + 1)}>
                Suivant ▸
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={async () => {
                  const result = await advance();
                  if (result?.applied) setLastOutcome(result.applied);
                }}
              >
                Continuer ▸▸
              </button>
            )}
          </div>
        </Panel>
      )}

      {/* ----------------------------- Choix ------------------------------ */}
      {node.type === 'choice' && (
        <Panel glow className="p-6 sm:p-8">
          <p className="text-lg text-slate-100 leading-relaxed">{node.prompt}</p>
          {node.context && <p className="text-sm text-slate-400 mt-3 italic">{node.context}</p>}

          <div className="mt-6 grid gap-3">
            {node.options.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={busy}
                onClick={async () => {
                  const result = await choose(option.id);
                  if (result?.applied) setLastOutcome(result.applied);
                }}
                className="panel card-hover text-left p-4 disabled:opacity-50"
              >
                <p className="font-semibold text-slate-100">{option.label}</p>
                {option.hint && <p className="text-sm text-slate-400 mt-1">{option.hint}</p>}
              </button>
            ))}
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Les conséquences sont calculées côté serveur et mémorisées : certains choix rouvrent des
            portes plusieurs chapitres plus tard.
          </p>
        </Panel>
      )}

      {/* ---------------------------- Combat ------------------------------ */}
      {(node.type === 'battle' || node.type === 'boss') && (
        <Panel
          glow
          className={`p-6 sm:p-8 ${node.isBoss ? 'ring-1 ring-rose-500/30' : ''}`}
        >
          {node.isBoss && (
            <p className="text-xs uppercase tracking-[0.3em] text-rose-400 mb-3">Boss de chapitre</p>
          )}
          <p className="text-lg text-slate-100 leading-relaxed">{node.text}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            {node.enemies.map((enemy, index) => (
              <div
                key={`${enemy.id}-${index}`}
                className="panel px-4 py-3 flex items-center gap-3 animate-pop-in"
              >
                <span className="text-3xl" aria-hidden="true">{enemy.icon}</span>
                <div>
                  <p className="text-slate-100 font-medium">{enemy.name}</p>
                  <p className="text-xs text-slate-500">Niveau {enemy.level}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Chip className={character.level >= node.recommendedLevel ? 'text-emerald-300' : 'text-rose-300'}>
              Niveau conseillé : {node.recommendedLevel}
            </Chip>
            <Chip>Votre niveau : {character.level}</Chip>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-danger"
              disabled={busy || character.hp <= 0}
              onClick={() => startStoryBattle()}
            >
              ⚔️ Engager le combat
            </button>
            <button type="button" className="btn-ghost" onClick={() => setScreen('map')}>
              🗺️ S’entraîner d’abord
            </button>
          </div>
        </Panel>
      )}

      {/* --------------------- Récompense / déblocage ---------------------- */}
      {(node.type === 'reward' || node.type === 'unlock' || node.type === 'chapter_end') && (
        <Panel glow className="p-6 sm:p-8 text-center">
          <div className="text-5xl mb-4 animate-float" aria-hidden="true">
            {node.type === 'unlock' ? '🗝️' : node.type === 'chapter_end' ? '🏁' : '🎁'}
          </div>
          <p className="text-slate-200 leading-relaxed max-w-2xl mx-auto">{node.text}</p>

          {node.type === 'reward' && node.items?.length > 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {node.items.map((entry) => (
                <Chip key={entry.itemId}>
                  {entry.item?.icon} {entry.item?.name} ×{entry.quantity}
                </Chip>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn-primary mt-6"
            disabled={busy}
            onClick={async () => {
              const result = await advance();
              if (result?.applied) setLastOutcome(result.applied);
            }}
          >
            Continuer ▸▸
          </button>
        </Panel>
      )}

      <ChapterTimeline story={story} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function OutcomeBanner({ outcome, onClose }) {
  return (
    <Panel className="p-4 mb-5 border-emerald-500/30 bg-emerald-500/5 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          {outcome.text && <p className="text-slate-200 leading-relaxed">{outcome.text}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            {outcome.xp > 0 && <Chip className="text-violet-300">+{outcome.xp} XP</Chip>}
            {outcome.gold > 0 && <Chip className="text-amber-300">+{outcome.gold} or</Chip>}
            {outcome.items?.map((entry) => (
              <Chip key={entry.itemId} className="text-emerald-300">
                {entry.item?.icon} {entry.item?.name} ×{entry.quantity}
              </Chip>
            ))}
            {outcome.levelsGained > 0 && (
              <Chip className="text-amber-200">Niveau +{outcome.levelsGained}</Chip>
            )}
          </div>
        </div>
        <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-200 text-xl leading-none">
          ×
        </button>
      </div>
    </Panel>
  );
}

function ChapterTimeline({ story }) {
  if (!story?.chapters) return null;
  const done = new Set(story.completedChapters ?? []);

  return (
    <div className="mt-8">
      <p className="stat-key mb-3">Progression de la campagne</p>
      <ol className="grid gap-2 sm:grid-cols-5">
        {story.chapters.map((chapter, index) => {
          const complete = done.has(chapter.id);
          const current = !complete && index === story.chapterIndex;
          return (
            <li
              key={chapter.id}
              className={`rounded-xl border px-3 py-2.5 text-xs transition-colors
                ${complete ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-200'
                  : current ? 'border-azur-400/50 bg-azur-500/10 text-azur-100'
                    : 'border-white/10 bg-black/20 text-slate-500'}`}
            >
              <p className="font-semibold">
                {complete ? '✔' : current ? '▸' : '·'} Chapitre {index + 1}
              </p>
              <p className="mt-0.5 truncate">{chapter.subtitle}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
