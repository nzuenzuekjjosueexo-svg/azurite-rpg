import { useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel, ElementTag } from '../components/ui';

const STAT_LABELS = { str: 'Force', agi: 'Agilité', int: 'Intel.', vit: 'Vitalité', luck: 'Chance' };

export default function CreationScreen() {
  const catalog = useGame((s) => s.catalog);
  const characters = useGame((s) => s.characters);
  const createCharacter = useGame((s) => s.createCharacter);
  const selectCharacter = useGame((s) => s.selectCharacter);
  const busy = useGame((s) => s.busy);

  const [classId, setClassId] = useState('vanguard');
  const [name, setName] = useState('');

  const classes = catalog?.classes ?? [];
  const selected = classes.find((c) => c.id === classId);

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    createCharacter(name.trim(), classId);
  };

  return (
    <div className="min-h-screen p-4 sm:p-8 relative z-10">
      <div className="max-w-6xl mx-auto animate-fade-in">
        <header className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-display text-azur-100 text-glow">
            Choisissez votre voie
          </h1>
          <p className="text-slate-400 mt-2 text-sm">
            La classe fixe votre courbe de progression, vos compétences de départ et votre affinité
            élémentaire. Elle ne se change plus ensuite.
          </p>
        </header>

        {characters.length > 0 && (
          <Panel className="p-4 mb-8">
            <p className="stat-key mb-3">Personnages existants</p>
            <div className="flex flex-wrap gap-3">
              {characters.map((character) => (
                <button
                  key={character.id}
                  type="button"
                  onClick={() => selectCharacter(character.id)}
                  className="btn-ghost"
                >
                  <span aria-hidden="true">{character.classIcon}</span>
                  {character.name} · Niv. {character.level}
                </button>
              ))}
            </div>
          </Panel>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-8">
          {classes.map((cls) => {
            const active = cls.id === classId;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => setClassId(cls.id)}
                className={`text-left p-5 rounded-2xl border transition-all duration-200
                  ${active
                    ? 'border-azur-400/60 bg-azur-500/10 shadow-glow -translate-y-1'
                    : 'border-white/10 bg-void-900/60 hover:border-white/25 hover:-translate-y-1'}`}
              >
                <div className="flex items-start justify-between">
                  <span className="text-4xl" aria-hidden="true">{cls.icon}</span>
                  <ElementTag element={cls.element} />
                </div>
                <h3 className="mt-3 text-lg font-display" style={{ color: cls.accent }}>
                  {cls.name}
                </h3>
                <p className="text-xs uppercase tracking-widest text-slate-500 mt-0.5">{cls.title}</p>
                <p className="text-sm text-slate-400 mt-3 leading-relaxed">{cls.description}</p>

                <div className="mt-4 grid grid-cols-5 gap-1 text-center">
                  {Object.entries(cls.base).map(([key, value]) => (
                    <div key={key} className="rounded-lg bg-black/40 border border-white/5 py-1.5">
                      <div className="text-[10px] text-slate-500 uppercase">{STAT_LABELS[key]}</div>
                      <div className="font-mono text-sm text-slate-200">{value}</div>
                      <div className="text-[10px] text-emerald-400/80 font-mono">
                        +{cls.growth[key]}/niv
                      </div>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <Panel glow className="p-6 max-w-xl mx-auto">
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="stat-key">Nom du héros</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={24}
                required
                placeholder="Kaito"
                className="mt-1.5 w-full rounded-xl bg-black/40 border border-white/10 px-4 py-3
                           text-slate-100 placeholder:text-slate-600 outline-none
                           focus:border-azur-400/60 focus:ring-2 focus:ring-azur-500/20 transition"
              />
            </label>

            {selected && (
              <p className="text-xs text-slate-500">
                Départ : {selected.startSkills.length} compétences,{' '}
                {selected.startItems.length} objets, dont l’équipement de base déjà porté.
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-3" disabled={busy || !name.trim()}>
              {busy ? 'Création…' : `Incarner un ${selected?.name ?? 'héros'}`}
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
