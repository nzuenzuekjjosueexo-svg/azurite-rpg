import { useEffect, useState } from 'react';
import { useGame } from '../store/useGame';
import { api } from '../api/client';
import { Panel, SectionTitle, BonusList, RARITY_STYLE, Chip, Spinner } from '../components/ui';

export default function ShopScreen() {
  const character = useGame((s) => s.character);
  const catalog = useGame((s) => s.catalog);
  const buy = useGame((s) => s.buy);
  const sell = useGame((s) => s.sell);
  const busy = useGame((s) => s.busy);

  const [stock, setStock] = useState(catalog?.shop ?? null);
  const [tab, setTab] = useState('buy');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (stock || !character) return;
    api.shop(character.id).then((result) => setStock(result.stock)).catch(() => setStock([]));
  }, [character, stock]);

  if (!character) return null;

  const sellable = character.inventory.filter((row) => !row.equippedSlot);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 animate-fade-in">
      <SectionTitle
        icon="🪙"
        title="Échoppe du Relais"
        subtitle="Ferrant ne vend plus grand-chose, mais ce qui reste est solide. Reprise à 40% du prix."
        right={<Chip className="text-amber-300">{character.gold.toLocaleString('fr-FR')} or</Chip>}
      />

      <div className="flex gap-2 mb-5">
        {[
          { id: 'buy', label: 'Acheter', icon: '🛒' },
          { id: 'sell', label: 'Vendre', icon: '💰' },
        ].map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={`btn ${tab === entry.id ? 'btn-primary' : 'btn-ghost'}`}
          >
            <span aria-hidden="true">{entry.icon}</span> {entry.label}
          </button>
        ))}

        {tab === 'buy' && (
          <label className="ml-auto flex items-center gap-2 text-sm text-slate-400">
            Quantité
            <input
              type="number"
              min={1}
              max={99}
              value={quantity}
              onChange={(event) => setQuantity(Math.max(1, Math.min(99, Number(event.target.value) || 1)))}
              className="w-20 rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 font-mono
                         text-slate-100 outline-none focus:border-azur-400/60"
            />
          </label>
        )}
      </div>

      {tab === 'buy' && (
        !stock ? (
          <Panel className="p-6"><Spinner label="Ouverture de la boutique…" /></Panel>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {stock.map((item) => {
              const total = item.price * quantity;
              const affordable = character.gold >= total;
              return (
                <Panel key={item.id} className="p-4 flex flex-col card-hover">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-medium ${RARITY_STYLE[item.rarity]?.split(' ')[0] ?? ''}`}>
                      {item.icon} {item.name}
                    </p>
                    <span className="font-mono text-amber-300 text-sm">{item.price} po</span>
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 mt-0.5">
                    {item.kind} · niv. {item.levelReq ?? 1}
                  </p>
                  <p className="text-sm text-slate-400 mt-2 flex-1">{item.description}</p>
                  <BonusList bonus={item.bonus} primaryLabels={catalog?.primaryLabels} />

                  <button
                    type="button"
                    className="btn-primary w-full mt-4 text-xs py-2"
                    disabled={busy || !affordable}
                    onClick={() => buy(item.id, quantity)}
                  >
                    {affordable ? `Acheter ×${quantity} — ${total} po` : 'Or insuffisant'}
                  </button>
                </Panel>
              );
            })}
          </div>
        )
      )}

      {tab === 'sell' && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sellable.length === 0 && (
            <Panel className="p-6 text-slate-500 sm:col-span-2 xl:col-span-3">
              Rien à vendre : tout est équipé ou le sac est vide.
            </Panel>
          )}
          {sellable.map((row) => {
            const unit = Math.max(1, Math.floor((row.item.price ?? 0) * 0.4));
            return (
              <Panel key={row.id} className="p-4 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <p className={`font-medium ${RARITY_STYLE[row.item.rarity]?.split(' ')[0] ?? ''}`}>
                    {row.item.icon} {row.item.name}
                    {row.quantity > 1 && <span className="text-slate-500 font-mono"> ×{row.quantity}</span>}
                  </p>
                  <span className="font-mono text-emerald-300 text-sm">{unit} po</span>
                </div>
                <p className="text-sm text-slate-400 mt-2 flex-1">{row.item.description}</p>
                <div className="flex gap-2 mt-4">
                  <button
                    type="button"
                    className="btn-ghost flex-1 text-xs py-2"
                    disabled={busy}
                    onClick={() => sell(row.id, 1)}
                  >
                    Vendre 1
                  </button>
                  {row.quantity > 1 && (
                    <button
                      type="button"
                      className="btn-ghost flex-1 text-xs py-2"
                      disabled={busy}
                      onClick={() => sell(row.id, row.quantity)}
                    >
                      Tout ({row.quantity})
                    </button>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
