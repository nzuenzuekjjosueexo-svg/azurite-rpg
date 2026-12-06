import { useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel } from '../components/ui';

export default function TitleScreen() {
  const createPlayer = useGame((s) => s.createPlayer);
  const busy = useGame((s) => s.busy);
  const [name, setName] = useState('');

  const submit = (event) => {
    event.preventDefault();
    createPlayer(name.trim() || 'Voyageur');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
      <div className="w-full max-w-xl text-center animate-slide-up">
        <div className="mb-10">
          <div className="text-7xl mb-4 animate-float" aria-hidden="true">💠</div>
          <h1 className="text-5xl sm:text-6xl font-display text-glow text-azur-100 tracking-[0.2em]">
            AZURITE
          </h1>
          <p className="mt-3 text-slate-400 font-display tracking-[0.35em] text-xs sm:text-sm uppercase">
            Chroniques du Relais
          </p>
        </div>

        <Panel glow className="p-8 text-left">
          <p className="text-slate-300 leading-relaxed mb-6">
            Il y a trois cents ans, chaque chose du monde contenait une petite lumière bleue.
            Elle s’éteint, objet par objet, village par village. Vous êtes la dernière personne
            capable de la porter.
          </p>

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="stat-key">Nom du joueur</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={32}
                placeholder="Voyageur"
                className="mt-1.5 w-full rounded-xl bg-black/40 border border-white/10 px-4 py-3
                           text-slate-100 placeholder:text-slate-600 outline-none
                           focus:border-azur-400/60 focus:ring-2 focus:ring-azur-500/20 transition"
              />
            </label>

            <button type="submit" className="btn-primary w-full py-3 text-base" disabled={busy}>
              {busy ? 'Ouverture…' : 'Commencer l’aventure'}
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed">
            Aucun mot de passe : la partie est solo et locale. Votre identifiant est conservé dans
            ce navigateur, et la progression vit dans la base SQLite du serveur.
          </p>
        </Panel>
      </div>
    </div>
  );
}
