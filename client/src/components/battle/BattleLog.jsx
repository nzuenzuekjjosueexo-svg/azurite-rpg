import { useEffect, useRef } from 'react';

/**
 * Traduit les événements bruts du moteur en lignes lisibles.
 * Le serveur envoie des données, jamais des phrases : la mise en mots est ici.
 */
export function describeEvent(event, nameOf, statusName) {
  switch (event.type) {
    case 'battle_start':
      return { text: '— Le combat commence —', tone: 'text-azur-300' };
    case 'turn_start':
      return { text: `Tour ${event.turn} · ${event.actorName}`, tone: 'text-slate-500' };
    case 'action':
      return {
        text: `${event.actorName} utilise ${event.abilityIcon} ${event.abilityName}`,
        tone: 'text-slate-200',
      };
    case 'damage': {
      if (event.statusTick) {
        return {
          text: `${nameOf(event.targetId)} subit ${event.amount} dégâts (${statusName(event.statusTick)})`,
          tone: 'text-orange-300',
        };
      }
      const flags = [
        event.crit ? 'CRITIQUE' : null,
        event.effectiveness === 'super' ? 'très efficace' : null,
        event.effectiveness === 'weak' ? 'peu efficace' : null,
      ].filter(Boolean);
      return {
        text: `${nameOf(event.targetId)} perd ${event.amount} PV${flags.length ? ` (${flags.join(', ')})` : ''}`,
        tone: event.crit ? 'text-amber-300 font-semibold' : 'text-rose-300',
      };
    }
    case 'heal':
      return { text: `${nameOf(event.targetId)} récupère ${event.amount} PV`, tone: 'text-emerald-300' };
    case 'mp':
      return {
        text: `${nameOf(event.targetId)} ${event.amount >= 0 ? 'récupère' : 'dépense'} ${Math.abs(event.amount)} PM`,
        tone: 'text-sky-300',
      };
    case 'miss':
      return { text: `${nameOf(event.targetId)} esquive !`, tone: 'text-slate-400 italic' };
    case 'status_applied':
      return {
        text: `${nameOf(event.targetId)} subit ${statusName(event.status)} (${event.duration} tours)`,
        tone: 'text-fuchsia-300',
      };
    case 'status_stacked':
      return {
        text: `${statusName(event.status)} s’intensifie sur ${nameOf(event.targetId)} (×${event.stacks})`,
        tone: 'text-fuchsia-300',
      };
    case 'status_resisted':
      return { text: `${nameOf(event.targetId)} résiste à ${statusName(event.status)}`, tone: 'text-slate-500' };
    case 'status_cleansed':
      return { text: `${statusName(event.status)} est dissipé sur ${nameOf(event.targetId)}`, tone: 'text-teal-300' };
    case 'status_expired':
      return { text: `${statusName(event.status)} se dissipe (${nameOf(event.targetId)})`, tone: 'text-slate-500' };
    case 'stunned':
      return { text: `${event.actorName} est étourdi et perd son tour`, tone: 'text-amber-300' };
    case 'down':
      return { text: `${event.name} s’effondre.`, tone: 'text-rose-400 font-semibold' };
    case 'flee':
      return {
        text: event.success ? 'Fuite réussie !' : event.boss ? 'Impossible de fuir un boss.' : 'La fuite échoue !',
        tone: event.success ? 'text-emerald-300' : 'text-rose-300',
      };
    case 'battle_end':
      return {
        text:
          event.status === 'victory' ? '— Victoire —'
            : event.status === 'defeat' ? '— Défaite —'
              : '— Repli —',
        tone: 'text-azur-300 font-semibold',
      };
    default:
      return null;
  }
}

export default function BattleLog({ events, combatants, statuses }) {
  const boxRef = useRef(null);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [events]);

  const nameOf = (id) => combatants.find((c) => c.id === id)?.name ?? '???';
  const statusName = (id) => statuses?.[id]?.name ?? id;

  const lines = events.map((event, index) => ({ ...describeEvent(event, nameOf, statusName), key: index }))
    .filter((line) => line.text);

  return (
    <div
      ref={boxRef}
      className="h-56 lg:h-full lg:max-h-[520px] overflow-y-auto rounded-xl bg-black/40 border border-white/10 p-3 space-y-1 font-mono text-[13px] leading-relaxed"
      aria-live="polite"
    >
      {lines.length === 0 && <p className="text-slate-600">En attente d’action…</p>}
      {lines.map((line) => (
        <p key={line.key} className={`${line.tone} animate-fade-in`}>
          {line.text}
        </p>
      ))}
    </div>
  );
}
