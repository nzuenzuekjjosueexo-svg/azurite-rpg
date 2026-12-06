import { useState } from 'react';
import { useGame } from '../store/useGame';
import { Panel, SectionTitle, BonusList, RARITY_STYLE, EmptyState, Chip } from '../components/ui';

const SLOTS = [
  { id: 'weapon', label: 'Arme', icon: '⚔️' },
  { id: 'armor', label: 'Armure', icon: '🛡️' },
  { id: 'accessory', label: 'Accessoire', icon: '💍' },
];

const KIND_GROUPS = [
  { id: 'weapon', label: 'Armes' },
  { id: 'armor', label: 'Armures' },
  { id: 'accessory', label: 'Accessoires' },
  { id: 'consumable', label: 'Consommables' },
  { id: 'material', label: 'Matériaux' },
];

export default function InventoryScreen() {
  const character = useGame((s) => s.character);
  const catalog = useGame((s) => s.catalog);
  const equip = useGame((s) => s.equip);
  const unequip = useGame((s) => s.unequip);
  const useItem = useGame((s) => s.useItem);
  const sell = useGame((s) => s.sell);
  const busy = useGame((s) => s.busy);

  const [filter, setFilter] = useState('all');

  if (!character) return null;

  const rows = character.inventory.filter((row) => filter === 'all' || row.item.kind === filter);
  const weight = character.inventory.reduce((sum, row) => sum + row.quantity, 0);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="🎒"
        title="Inventaire"
        subtitle="Équiper modifie immédiatement les stats dérivées, recalculées côté serveur."
        right={<Chip>{weight} objet(s)</Chip>}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Équipement porté */}
        <Panel className="p-5 h-fit">
          <h3 className="font-display text-lg mb-4">Équipement porté</h3>
          <div className="space-y-3">
            {SLOTS.map((slot) => {
              const item = character.equipment[slot.id];
              return (
                <div
                  key={slot.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    item ? 'border-azur-400/30 bg-azur-500/5' : 'border-dashed border-white/15 bg-black/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="stat-key">{slot.icon} {slot.label}</p>
                      {item ? (
                        <>
                          <p className={`font-medium mt-1 ${RARITY_STYLE[item.rarity]?.split(' ')[0] ?? ''}`}>
                            {item.icon} {item.name}
                          </p>
                          <BonusList bonus={item.bonus} primaryLabels={catalog?.primaryLabels} />
                        </>
                      ) : (
                        <p className="text-slate-600 text-sm mt-1 italic">Emplacement vide</p>
                      )}
                    </div>
                    {item && (
                      <button
                        type="button"
                        className="btn-ghost text-xs px-2.5 py-1"
                        disabled={busy}
                        onClick={() => unequip(slot.id)}
                      >
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-5 border-t border-white/10">
            <p className="stat-key mb-2">Stats résultantes</p>
            <dl className="grid grid-cols-2 gap-2">
              {[
                ['ATQ', character.stats.atk], ['MAG', character.stats.mag],
                ['DÉF', character.stats.def], ['RÉS', character.stats.res],
                ['VIT', character.stats.spd], ['PV max', character.stats.maxHp],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-black/30 border border-white/5 px-3 py-2">
                  <dt className="stat-key">{label}</dt>
                  <dd className="font-mono text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>

        {/* Sac */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-1.5 mb-4">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`chip ${filter === 'all' ? 'border-azur-400/50 text-azur-100' : ''}`}
            >
              Tout
            </button>
            {KIND_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setFilter(group.id)}
                className={`chip ${filter === group.id ? 'border-azur-400/50 text-azur-100' : ''}`}
              >
                {group.label}
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <Panel><EmptyState icon="🎒" title="Rien ici" hint="Explorez ou passez à l’échoppe." /></Panel>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rows.map((row) => {
                const equippable = ['weapon', 'armor', 'accessory'].includes(row.item.kind);
                const usable = row.item.kind === 'consumable' && (row.item.effect?.hp || row.item.effect?.mp);
                const levelOk = character.level >= (row.item.levelReq ?? 1);

                return (
                  <Panel
                    key={row.id}
                    className={`p-4 flex flex-col ${row.equippedSlot ? 'border-azur-400/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`font-medium truncate ${RARITY_STYLE[row.item.rarity]?.split(' ')[0] ?? ''}`}>
                          {row.item.icon} {row.item.name}
                          {row.quantity > 1 && (
                            <span className="text-slate-500 font-mono text-sm"> ×{row.quantity}</span>
                          )}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-slate-500 mt-0.5">
                          {row.item.rarity} · niv. {row.item.levelReq ?? 1} requis
                        </p>
                      </div>
                      {row.equippedSlot && <span className="chip text-azur-200">porté</span>}
                    </div>

                    <p className="text-sm text-slate-400 mt-2 flex-1">{row.item.description}</p>
                    <BonusList bonus={row.item.bonus} primaryLabels={catalog?.primaryLabels} />

                    <div className="flex flex-wrap gap-2 mt-4">
                      {equippable && !row.equippedSlot && (
                        <button
                          type="button"
                          className="btn-primary text-xs px-3 py-1.5"
                          disabled={busy || !levelOk}
                          onClick={() => equip(row.id)}
                          title={levelOk ? undefined : `Niveau ${row.item.levelReq} requis`}
                        >
                          Équiper
                        </button>
                      )}
                      {usable && (
                        <button
                          type="button"
                          className="btn-ghost text-xs px-3 py-1.5"
                          disabled={busy}
                          onClick={() => useItem(row.itemId)}
                        >
                          Utiliser
                        </button>
                      )}
                      {!row.equippedSlot && (
                        <button
                          type="button"
                          className="btn-ghost text-xs px-3 py-1.5 ml-auto"
                          disabled={busy}
                          onClick={() => sell(row.id, 1)}
                        >
                          Vendre ({Math.max(1, Math.floor((row.item.price ?? 0) * 0.4))} po)
                        </button>
                      )}
                    </div>
                  </Panel>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
