import { useEffect, useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel, SectionTitle, Chip, Modal } from '../components/ui';

const SLOTS = [1, 2, 3];

export default function SavesScreen() {
  const saves = useGame((s) => s.saves);
  const character = useGame((s) => s.character);
  const characters = useGame((s) => s.characters);
  const loadSaves = useGame((s) => s.loadSaves);
  const saveGame = useGame((s) => s.saveGame);
  const loadGame = useGame((s) => s.loadGame);
  const deleteSave = useGame((s) => s.deleteSave);
  const selectCharacter = useGame((s) => s.selectCharacter);
  const setScreen = useGame((s) => s.setScreen);
  const resetLocal = useGame((s) => s.resetLocal);
  const busy = useGame((s) => s.busy);

  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    loadSaves();
  }, [loadSaves]);

  if (!character) return null;

  const bySlot = new Map(saves.map((save) => [save.slot, save]));

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="💾"
        title="Parties"
        subtitle="Trois emplacements. La sauvegarde copie l’état complet du personnage : stats, sac, compétences et avancement narratif."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {SLOTS.map((slot) => {
          const save = bySlot.get(slot);
          return (
            <Panel key={slot} className={`p-5 flex flex-col ${save ? '' : 'border-dashed'}`}>
              <p className="stat-key">Emplacement {slot}</p>

              {save ? (
                <>
                  <p className="font-display text-lg mt-1 text-slate-100">{save.label}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    <Chip>Niv. {save.character.level}</Chip>
                    <Chip>Chap. {save.character.chapterIndex + 1}</Chip>
                    <Chip className="text-amber-300">{save.character.gold} or</Chip>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3">
                    {new Date(save.savedAt).toLocaleString('fr-FR')}
                  </p>

                  <div className="flex gap-2 mt-auto pt-4">
                    <button
                      type="button"
                      className="btn-primary flex-1 text-xs py-2"
                      disabled={busy}
                      onClick={() => loadGame(slot)}
                    >
                      Charger
                    </button>
                    <button
                      type="button"
                      className="btn-ghost text-xs py-2"
                      disabled={busy}
                      onClick={() => setConfirm(slot)}
                    >
                      🗑️
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost w-full mt-2 text-xs py-2"
                    disabled={busy}
                    onClick={() => saveGame(slot)}
                  >
                    Écraser
                  </button>
                </>
              ) : (
                <>
                  <p className="text-slate-600 italic mt-2 flex-1">Emplacement libre</p>
                  <button
                    type="button"
                    className="btn-primary w-full mt-4 text-xs py-2"
                    disabled={busy}
                    onClick={() => saveGame(slot)}
                  >
                    Sauvegarder ici
                  </button>
                </>
              )}
            </Panel>
          );
        })}
      </div>

      {characters.length > 1 && (
        <Panel className="p-5 mt-6">
          <h3 className="font-display text-lg mb-3">Changer de héros</h3>
          <div className="flex flex-wrap gap-2">
            {characters.map((entry) => (
              <button
                key={entry.id}
                type="button"
                disabled={busy || entry.id === character.id}
                className={`btn-ghost ${entry.id === character.id ? 'border-azur-400/50 text-azur-100' : ''}`}
                onClick={() => selectCharacter(entry.id)}
              >
                {entry.classIcon} {entry.name} · Niv. {entry.level}
              </button>
            ))}
          </div>
        </Panel>
      )}

      <Panel className="p-5 mt-6 border-rose-500/25">
        <h3 className="font-display text-lg mb-2 text-rose-200">Zone dangereuse</h3>
        <p className="text-sm text-slate-400 mb-4">
          Créer un nouveau héros ou oublier ce navigateur. Les données restent en base côté serveur.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => setScreen('creation')}>
            ➕ Nouveau héros
          </button>
          <button type="button" className="btn-danger" onClick={resetLocal}>
            🚪 Se déconnecter de ce navigateur
          </button>
        </div>
      </Panel>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title="Supprimer cette sauvegarde ?"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setConfirm(null)}>
              Annuler
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={async () => {
                await deleteSave(confirm);
                setConfirm(null);
              }}
            >
              Supprimer
            </button>
          </>
        }
      >
        <p className="text-slate-300">
          L’emplacement {confirm} sera vidé. Le personnage lui-même n’est pas supprimé.
        </p>
      </Modal>
    </div>
  );
}
