import { useState } from 'react';
import { ELEMENT_STYLE } from '../ui';

const TABS = [
  { id: 'main', label: 'Actions', icon: '⚔️' },
  { id: 'skills', label: 'Compétences', icon: '✨' },
  { id: 'items', label: 'Objets', icon: '🎒' },
];

export default function ActionBar({ character, battle, onAct, disabled, targetId }) {
  const [tab, setTab] = useState('main');

  const player = battle.combatants.find((c) => c.side === 'player');
  const silenced = player?.statuses?.some((s) => s.id === 'silence');
  const bossFight = battle.combatants.some((c) => c.side === 'enemy' && c.isBoss);

  const consumables = character.inventory.filter(
    (row) => row.item.kind === 'consumable' && !row.equippedSlot,
  );

  return (
    <div className="panel p-4">
      <div className="flex gap-1.5 mb-4">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold border transition-all
              ${tab === entry.id
                ? 'border-azur-400/50 bg-azur-500/15 text-azur-100'
                : 'border-white/10 text-slate-400 hover:text-slate-100 hover:bg-white/5'}`}
          >
            <span className="mr-1.5" aria-hidden="true">{entry.icon}</span>
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'main' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn-primary py-3"
            disabled={disabled}
            onClick={() => onAct({ type: 'attack', targetId })}
          >
            ⚔️ Attaquer
          </button>
          <button
            type="button"
            className="btn-ghost py-3"
            disabled={disabled}
            onClick={() => onAct({ type: 'defend' })}
            title="Réduit fortement les dégâts subis et restaure 8% des PM"
          >
            🛡️ Défendre
          </button>
          <button
            type="button"
            className="btn-ghost py-3 col-span-2"
            disabled={disabled || bossFight}
            onClick={() => onAct({ type: 'flee' })}
            title={bossFight ? 'On ne fuit pas un boss' : 'Chance basée sur l’écart de vitesse'}
          >
            🏃 {bossFight ? 'Fuite impossible' : 'Fuir'}
          </button>
        </div>
      )}

      {tab === 'skills' && (
        <div className="grid gap-2 max-h-64 overflow-y-auto pr-1">
          {silenced && (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              🔇 Vous êtes réduit au silence : aucune compétence utilisable.
            </p>
          )}
          {character.skills.known.length === 0 && (
            <p className="text-sm text-slate-500">Aucune compétence apprise.</p>
          )}
          {character.skills.known.map((skill) => {
            const tooExpensive = player.mp < skill.mpCost;
            const element = ELEMENT_STYLE[skill.element] ?? ELEMENT_STYLE.neutral;
            return (
              <button
                key={skill.id}
                type="button"
                disabled={disabled || tooExpensive || silenced}
                onClick={() => onAct({ type: 'skill', skillId: skill.id, targetId })}
                className="text-left rounded-xl border border-white/10 bg-black/30 px-3 py-2.5
                           hover:border-azur-400/50 hover:bg-azur-500/10 transition-all
                           disabled:opacity-40 disabled:hover:border-white/10 disabled:hover:bg-black/30"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-slate-100">
                    <span className="mr-1.5" aria-hidden="true">{skill.icon}</span>
                    {skill.name}
                  </span>
                  <span className={`font-mono text-xs ${tooExpensive ? 'text-rose-400' : 'text-sky-300'}`}>
                    {skill.mpCost} PM
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{skill.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-1.5 text-[10px] uppercase tracking-wider">
                  <span className={element.color}>{element.icon} {element.label}</span>
                  <span className="text-slate-500">
                    {skill.target === 'all_enemies' ? 'Tous les ennemis'
                      : skill.target === 'self' ? 'Soi-même' : 'Cible unique'}
                  </span>
                  {skill.hits > 1 && <span className="text-amber-300">×{skill.hits} frappes</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'items' && (
        <div className="grid gap-2 max-h-64 overflow-y-auto pr-1">
          {consumables.length === 0 && (
            <p className="text-sm text-slate-500">Aucun consommable dans le sac.</p>
          )}
          {consumables.map((row) => (
            <button
              key={row.id}
              type="button"
              disabled={disabled}
              onClick={() => onAct({ type: 'item', itemId: row.itemId })}
              className="text-left rounded-xl border border-white/10 bg-black/30 px-3 py-2.5
                         hover:border-emerald-400/50 hover:bg-emerald-500/10 transition-all
                         disabled:opacity-40"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-slate-100">
                  <span className="mr-1.5" aria-hidden="true">{row.item.icon}</span>
                  {row.item.name}
                </span>
                <span className="font-mono text-xs text-slate-400">×{row.quantity}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{row.item.description}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
