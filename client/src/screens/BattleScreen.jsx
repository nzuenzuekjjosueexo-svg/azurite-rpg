import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel } from '../components/ui';
import CombatantCard from '../components/battle/CombatantCard';
import ActionBar from '../components/battle/ActionBar';
import BattleLog from '../components/battle/BattleLog';
import RewardOverlay from '../components/battle/RewardOverlay';

let floaterSeq = 0;

export default function BattleScreen() {
  const battle = useGame((s) => s.battle);
  const events = useGame((s) => s.events);
  const outcome = useGame((s) => s.outcome);
  const character = useGame((s) => s.character);
  const catalog = useGame((s) => s.catalog);
  const storyIntro = useGame((s) => s.storyIntro);
  const act = useGame((s) => s.act);
  const leaveBattle = useGame((s) => s.leaveBattle);
  const busy = useGame((s) => s.busy);

  const [log, setLog] = useState([]);
  const [floaters, setFloaters] = useState([]);
  const [targetId, setTargetId] = useState(null);
  const [introIndex, setIntroIndex] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const lastEventsRef = useRef(null);

  /* Accumule le journal et déclenche les nombres flottants. */
  useEffect(() => {
    if (!events || events === lastEventsRef.current) return;
    lastEventsRef.current = events;
    setLog((previous) => [...previous, ...events].slice(-160));

    const fresh = [];
    for (const event of events) {
      if (event.type === 'damage' && event.amount > 0) {
        fresh.push({
          id: (floaterSeq += 1),
          targetId: event.targetId,
          text: `-${event.amount}${event.crit ? ' !' : ''}`,
          tone: event.crit ? 'text-amber-300' : 'text-rose-300',
        });
      } else if (event.type === 'heal' && event.amount > 0) {
        fresh.push({
          id: (floaterSeq += 1),
          targetId: event.targetId,
          text: `+${event.amount}`,
          tone: 'text-emerald-300',
        });
      } else if (event.type === 'miss') {
        fresh.push({ id: (floaterSeq += 1), targetId: event.targetId, text: 'raté', tone: 'text-slate-300' });
      }
    }
    if (fresh.length === 0) return undefined;

    setFloaters((previous) => [...previous, ...fresh]);
    const ids = new Set(fresh.map((f) => f.id));
    const timer = setTimeout(() => {
      setFloaters((previous) => previous.filter((f) => !ids.has(f.id)));
    }, 1200);
    return () => clearTimeout(timer);
  }, [events]);

  /* Cible par défaut : le premier ennemi vivant. */
  useEffect(() => {
    if (!battle) return;
    const alive = battle.combatants.filter((c) => c.side === 'enemy' && c.alive);
    if (alive.length === 0) return;
    if (!targetId || !alive.some((c) => c.id === targetId)) setTargetId(alive[0].id);
  }, [battle, targetId]);

  /* Raccourcis clavier : A attaquer, D défendre, F fuir, 1-9 cibler. */
  useEffect(() => {
    const onKey = (event) => {
      if (!battle || battle.status !== 'active' || busy || outcome) return;
      if (event.target instanceof HTMLInputElement) return;
      const enemies = battle.combatants.filter((c) => c.side === 'enemy' && c.alive);

      if (event.key.toLowerCase() === 'a') act({ type: 'attack', targetId });
      else if (event.key.toLowerCase() === 'd') act({ type: 'defend' });
      else if (event.key.toLowerCase() === 'f') act({ type: 'flee' });
      else if (/^[1-9]$/.test(event.key)) {
        const chosen = enemies[Number(event.key) - 1];
        if (chosen) setTargetId(chosen.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [battle, busy, outcome, targetId, act]);

  const floatersFor = useMemo(() => {
    const map = new Map();
    for (const floater of floaters) {
      if (!map.has(floater.targetId)) map.set(floater.targetId, []);
      map.get(floater.targetId).push(floater);
    }
    return map;
  }, [floaters]);

  if (!battle || !character) return null;

  const player = battle.combatants.find((c) => c.side === 'player');
  const enemies = battle.combatants.filter((c) => c.side === 'enemy');
  const canAct = battle.status === 'active' && battle.phase === 'awaiting_input' && !busy && !outcome;

  /* Dialogue d'introduction d'un boss scénarisé. */
  if (storyIntro && storyIntro.length > 0 && !introDone) {
    const line = storyIntro[introIndex];
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 animate-fade-in">
        <Panel glow className="w-full max-w-2xl p-8">
          <div className="flex gap-4">
            <span className="text-4xl shrink-0 animate-float" aria-hidden="true">{line.portrait}</span>
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-rose-300 mb-2">{line.speaker}</p>
              <p className="text-lg text-slate-100 leading-relaxed">{line.text}</p>
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (introIndex < storyIntro.length - 1) setIntroIndex((i) => i + 1);
                else setIntroDone(true);
              }}
            >
              {introIndex < storyIntro.length - 1 ? 'Suivant ▸' : 'Commencer ⚔️'}
            </button>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 animate-fade-in">
      {/* Ordre des tours */}
      <Panel className="p-3 mb-5">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
          <span className="stat-key shrink-0">Ordre d’action</span>
          {battle.order.map((entry, index) => (
            <div
              key={`${entry.id}-${index}`}
              className={`shrink-0 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm
                ${index === 0 ? 'border-amber-400/60 bg-amber-500/10' : 'border-white/10 bg-black/30'}
                ${entry.side === 'player' ? 'text-azur-200' : 'text-rose-200'}`}
            >
              <span aria-hidden="true">{entry.icon}</span>
              <span className="hidden sm:inline">{entry.name}</span>
            </div>
          ))}
          <span className="ml-auto shrink-0 chip">Tour {battle.turn}</span>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Champ de bataille */}
        <div className="lg:col-span-2 space-y-5">
          <div>
            <p className="stat-key mb-2">
              Ennemis · cliquez pour cibler (touches 1-{Math.min(9, enemies.length)})
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {enemies.map((enemy) => (
                <CombatantCard
                  key={enemy.id}
                  combatant={enemy}
                  isTargeted={enemy.id === targetId}
                  selectable
                  onSelect={() => setTargetId(enemy.id)}
                  isActive={battle.activeId === enemy.id}
                  floaters={floatersFor.get(enemy.id) ?? []}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="stat-key mb-2">Vous</p>
            <CombatantCard
              combatant={player}
              isActive={battle.activeId === player.id}
              floaters={floatersFor.get(player.id) ?? []}
            />
          </div>

          {canAct ? (
            <ActionBar
              character={character}
              battle={battle}
              targetId={targetId}
              disabled={!canAct}
              onAct={act}
            />
          ) : (
            <Panel className="p-4 text-center text-slate-400">
              {busy ? 'Résolution du tour…' : 'Combat terminé.'}
            </Panel>
          )}
        </div>

        {/* Journal */}
        <div className="lg:sticky lg:top-40 lg:self-start">
          <p className="stat-key mb-2">Journal de combat</p>
          <BattleLog events={log} combatants={battle.combatants} statuses={catalog?.statuses} />
          <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
            Chaque ligne provient d’un événement calculé par le serveur. Le client n’invente ni
            dégâts ni jets de dés — il met en mots ce qu’on lui envoie.
          </p>
        </div>
      </div>

      <RewardOverlay outcome={outcome} onContinue={leaveBattle} busy={busy} />
    </div>
  );
}
